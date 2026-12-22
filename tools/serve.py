#!/usr/bin/env python3
"""Local device preview using the Mac's existing trusted development certificate."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import ssl
from tempfile import TemporaryDirectory


@contextmanager
def preview_directory(root):
    root = root.resolve()
    files = re.search(r'const FILES = \[(.*?)\];', (root / 'sw.js').read_text(), re.S)
    if not files:
        raise ValueError('Cannot find the offline asset list')
    with TemporaryDirectory(prefix='pass-roll-preview-') as temporary:
        directory = Path(temporary)
        for name in re.findall(r"'([^']+)'", files.group(1)) + ['sw.js']:
            name = 'index.html' if name == './' else name
            source = root / name
            if any(part.startswith('.') for part in Path(name).parts) or not source.resolve().is_relative_to(root):
                raise ValueError('Preview assets must stay inside the public project')
            if not source.is_file():
                raise FileNotFoundError(source)
            target = directory / name
            target.parent.mkdir(parents=True, exist_ok=True)
            if not target.exists():
                target.symlink_to(source)
        yield directory


def main():
    root = Path(__file__).resolve().parents[1]
    certificates = Path.home() / 'Library/Application Support/Earthword Preview'
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(certificates / 'server.pem', certificates / 'server-key.pem')
    with preview_directory(root) as directory:
        handler = partial(SimpleHTTPRequestHandler, directory=str(directory))
        with ThreadingHTTPServer(('0.0.0.0', 8444), handler) as server:
            server.socket = context.wrap_socket(server.socket, server_side=True)
            print('Pass & Roll: https://Scotts-MacBook-Air-2.local:8444/ (Ctrl-C to stop)', flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == '__main__':
    main()
