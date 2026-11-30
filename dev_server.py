import http.server
import socketserver
import json
import os
import sys
import base64
import re
from save_catalog import save_and_rebuild_catalog

PORT = 8000

class GravoraRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Unconditionally disable caching for all files and directories in dev mode
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_POST(self):
        if self.path == '/api/save-catalog':
            try:
                content_length = int(self.headers.get('Content-Length', 0))
                body = self.rfile.read(content_length).decode('utf-8')
                payload = json.loads(body)
                products_list = payload.get('products', [])

                if not products_list or not isinstance(products_list, list):
                    self.send_error_response(400, "Invalid products list payload.")
                    return

                ok, msg = save_and_rebuild_catalog(products_list)
                if ok:
                    self.send_json_response(200, {
                        "success": True,
                        "message": "Product catalog saved to disk and storefront rebuilt successfully!",
                        "count": len(products_list)
                    })
                else:
                    self.send_error_response(500, f"Error rebuilding site: {msg}")

            except Exception as e:
                self.send_error_response(500, f"Server error saving catalog: {str(e)}")

        elif self.path == '/api/upload-photo':
            try:
                content_length = int(self.headers.get('Content-Length', 0))
                if content_length > 10 * 1024 * 1024:
                    self.send_error_response(413, "Payload exceeds maximum 10MB limit.")
                    return

                body = self.rfile.read(content_length).decode('utf-8')
                payload = json.loads(body)

                filename = payload.get('filename', 'photo.jpg')
                # Enforce clean filename and strict image extension whitelist
                clean_name = re.sub(r'[^a-zA-Z0-9_\-\.]', '_', os.path.basename(filename))
                ext = os.path.splitext(clean_name)[1].lower()
                if ext not in ('.jpg', '.jpeg', '.png', '.webp'):
                    self.send_error_response(400, "Invalid image file type. Allowed: .jpg, .jpeg, .png, .webp")
                    return

                base64_data = payload.get('data', '')
                if ',' in base64_data:
                    base64_data = base64_data.split(',', 1)[1]

                img_bytes = base64.b64decode(base64_data)

                # Validate max file size (5MB)
                if len(img_bytes) > 5 * 1024 * 1024:
                    self.send_error_response(400, "Image exceeds maximum allowed size of 5MB.")
                    return

                # Validate image header magic bytes
                is_valid_image = False
                if ext in ('.jpg', '.jpeg') and img_bytes.startswith(b'\xff\xd8\xff'):
                    is_valid_image = True
                elif ext == '.png' and img_bytes.startswith(b'\x89PNG\r\n\x1a\n'):
                    is_valid_image = True
                elif ext == '.webp' and img_bytes.startswith(b'RIFF') and len(img_bytes) >= 12 and img_bytes[8:12] == b'WEBP':
                    is_valid_image = True

                if not is_valid_image:
                    self.send_error_response(400, "Corrupted image file or invalid image magic bytes.")
                    return

                # Save into assets/uploads directory
                upload_dir = os.path.join(os.path.dirname(__file__), 'assets', 'uploads')
                os.makedirs(upload_dir, exist_ok=True)

                file_path = os.path.join(upload_dir, clean_name)
                with open(file_path, 'wb') as f:
                    f.write(img_bytes)

                rel_url = f'assets/uploads/{clean_name}'
                self.send_json_response(200, {
                    "success": True,
                    "url": rel_url,
                    "filename": clean_name
                })

            except Exception as e:
                self.send_error_response(500, f"Error saving photo: {str(e)}")

        else:
            self.send_error_response(404, "Endpoint not found.")

    def send_json_response(self, code, data):
        res = json.dumps(data).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(res)))
        self.end_headers()
        self.wfile.write(res)

    def send_error_response(self, code, msg):
        self.send_json_response(code, {
            "success": False,
            "error": msg
        })

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    with socketserver.TCPServer(("", port), GravoraRequestHandler) as httpd:
        print(f"[Gravora] Dev Server with Catalog API active on http://localhost:{port}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server.")
