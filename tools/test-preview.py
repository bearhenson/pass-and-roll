"""Check that the LAN preview serves live game assets without private project files."""
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from serve import preview_directory


class PreviewTest(unittest.TestCase):
    def test_public_files_only_and_live_edits(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary)
            (root / 'sw.js').write_text("const FILES = ['./', 'index.html', 'styles.css'];")
            for name in ['index.html', 'styles.css', '.env', 'README.md', 'server-key.pem']:
                (root / name).write_text('fixture')
            with preview_directory(root) as directory:
                self.assertEqual({p.name for p in directory.iterdir()}, {'index.html', 'styles.css', 'sw.js'})
                (root / 'index.html').write_text('local update')
                self.assertEqual((directory / 'index.html').read_text(), 'local update')
            self.assertFalse(directory.exists())

    def test_rejects_private_paths_and_external_symlinks(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary) / 'project'
            root.mkdir()
            outside = Path(temporary) / 'private.txt'
            outside.write_text('private')
            (root / 'leak.txt').symlink_to(outside)
            for name in ['../private.txt', '.env', 'leak.txt', str(outside)]:
                (root / 'sw.js').write_text("const FILES = ['" + name + "'];")
                with self.assertRaises(ValueError):
                    with preview_directory(root):
                        self.fail('Private asset was accepted')


if __name__ == '__main__':
    unittest.main()
