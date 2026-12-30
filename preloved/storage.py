import os
import uuid

import cloudinary
import cloudinary.uploader
from django.core.files.storage import FileSystemStorage


class CloudinaryUploadStorage(FileSystemStorage):
    """Send new uploads to Cloudinary; keep serving older files from MEDIA_URL.

    Cloudinary files are stored in the database as "cloudinary/<id>.<ext>", which
    tells them apart from photos that ship with the project. Credentials are read
    from the CLOUDINARY_URL environment variable by the cloudinary package.
    """

    PREFIX = 'cloudinary/'

    def _is_remote(self, name):
        return name.startswith(self.PREFIX)

    def _public_id(self, name):
        return os.path.splitext(name[len(self.PREFIX):])[0]

    def _save(self, name, content):
        folder = os.path.dirname(name).replace('\\', '/')
        content.seek(0)
        result = cloudinary.uploader.upload(
            content, public_id=f'{folder}/{uuid.uuid4().hex}', resource_type='image'
        )
        return f"{self.PREFIX}{result['public_id']}.{result['format']}"

    def url(self, name):
        if self._is_remote(name):
            return cloudinary.CloudinaryImage(name[len(self.PREFIX):]).build_url(secure=True)
        return super().url(name)

    def exists(self, name):
        # Upload names are random, so a remote name can never collide.
        return False if self._is_remote(name) else super().exists(name)

    def delete(self, name):
        if self._is_remote(name):
            cloudinary.uploader.destroy(self._public_id(name), resource_type='image')
        else:
            super().delete(name)
