"""Typed Cloudinary media storage.

``MediaCloudinaryStorage`` always uploads and links media as Cloudinary
``image`` resources, which can never represent uploaded video files. This
subclass picks the Cloudinary resource type per file name so video files
land as ``video`` resources while images keep ``image``.
"""

from cloudinary_storage.storage import MediaCloudinaryStorage


class TypedMediaCloudinaryStorage(MediaCloudinaryStorage):
    VIDEO_EXTENSIONS = {'mp4', 'mov', 'webm', 'avi', 'm4v', 'mkv'}

    def _get_resource_type(self, name):
        extension = name.rsplit('.', 1)[-1].lower() if '.' in name else ''
        if extension in self.VIDEO_EXTENSIONS:
            return 'video'
        return self.RESOURCE_TYPE
