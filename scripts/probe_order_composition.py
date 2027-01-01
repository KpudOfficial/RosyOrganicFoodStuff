"""Local production-mode probe for the order-form checkbox composition.

Run from the backend directory with production settings active:

    cd backend
    $env:DJANGO_ENV='production'
    ..\\venv\\Scripts\\python.exe ..\\scripts\\probe_order_composition.py

Mirrors the payload the rewritten OrderForm posts: two selected checkbox
lines composed as ``name - qty x unit`` plus a final ``Notes/other: `` line,
submitted anonymously to POST /api/orders/. Asserts the endpoint returns
201, that the stored Order.products_requested keeps the readable lines
exactly as composed, and that GET /api/categories/ (the form's grouping
source) still answers 200. The probe Order row is deleted via ORM teardown,
following the pattern in scripts/probe_live_fixes.py.
"""

import os
import sys
from pathlib import Path

import django

# The Django project (config/) lives in the repo's backend directory.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'backend'))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from rest_framework.test import APIClient  # noqa: E402

from store.models import Category, Order, Product  # noqa: E402

PROBE_HOST = 'rosyorganicfoods.com'
PROBE_EMAIL = 'probe-order-composition@example.com'

failures = []


def report(label, ok, detail=''):
    print(f"{'PASS' if ok else 'FAIL'} {label}{(' ' + detail) if detail else ''}")
    if not ok:
        failures.append(label)


def compose_lines(products, notes):
    """Replicate OrderForm.handleSubmit's products_requested composition."""
    lines = [
        f"{p.name} \u2014 {qty} \u00d7 {p.selling_unit or 'item'}"
        for p, qty in products
    ]
    requested = '\n'.join(lines)
    if notes:
        requested = f"{requested}\nNotes/other: {notes}"
    return requested


def main():
    client = APIClient()

    def call(method, path, **kwargs):
        return getattr(client, method)(path, secure=True, HTTP_HOST=PROBE_HOST, **kwargs)

    available = list(Product.objects.filter(in_stock=True).order_by('name'))
    if len(available) < 2:
        print('FAIL not enough in-stock products to mirror a two-line checkbox order')
        return 1
    chosen = [
        (available[0], 2),
        (available[1], 1),
    ]
    notes = 'Please include extra pepper.'
    expected_products_requested = compose_lines(chosen, notes)

    payload = {
        'full_name': 'Order Checkbox Probe',
        'email': PROBE_EMAIL,
        'phone': '+237600000000',
        'country': 'Cameroon',
        'city': 'Bamenda',
        'delivery_type': 'pickup',
        'products_requested': expected_products_requested,
        'quantity_notes': notes,
        'preferred_currency': 'XAF',
    }

    created_pk = None
    try:
        response = call('get', '/api/categories/')
        categories_ok = (
            response.status_code == 200
            and Category.objects.count() <= len(response.data)
        )
        report('GET /api/categories/', categories_ok, f'status={response.status_code}')

        response = call('post', '/api/orders/', data=payload, format='json')
        ok = response.status_code == 201
        if ok:
            created_pk = response.data.get('id')
        report('POST /api/orders/ composed checkbox payload', ok, f'status={response.status_code} body={getattr(response, "data", None)!r}')

        if created_pk is None:
            report('stored Order row retrievable', False, 'no created pk to look up')
        else:
            order = Order.objects.filter(pk=created_pk).first()
            report(
                'stored products_requested keeps readable composed lines',
                order is not None and order.products_requested == expected_products_requested,
                f'products_requested={getattr(order, "products_requested", None)!r}',
            )
            report(
                'stored quantity_notes keeps the notes textarea value',
                order is not None and order.quantity_notes == notes,
                f'quantity_notes={getattr(order, "quantity_notes", None)!r}',
            )
    finally:
        if created_pk is not None:
            Order.objects.filter(pk=created_pk).delete()
            print(f'CLEANUP deleted probe Order row {created_pk}')
        leftover = Order.objects.filter(email=PROBE_EMAIL).delete()
        if leftover[0]:
            print(f'CLEANUP deleted {leftover[0]} leftover probe Order row(s)')

    if failures:
        print(f"{len(failures)} probe(s) failed: {', '.join(failures)}")
        return 1
    print('All probes passed.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
