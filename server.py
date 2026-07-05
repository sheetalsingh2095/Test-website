import http.server
import socketserver
import json
import os
from datetime import datetime

PORT = 8080
DB_FILE = 'enquiries.json'

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    
    def log_message(self, format, *args):
        # Override to suppress default console log clutter, but log main hits
        super().log_message(format, *args)

    def end_headers(self):
        # Add CORS and Cache Control headers
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

    def do_OPTIONS(self):
        # Handle preflight options requests
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        # Handle GET /api/enquiries
        if self.path == '/api/enquiries':
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            
            enquiries = []
            if os.path.exists(DB_FILE):
                try:
                    with open(DB_FILE, 'r', encoding='utf-8') as f:
                        content = f.read().strip()
                        if content:
                            enquiries = json.loads(content)
                except Exception as e:
                    print(f"Error reading database file: {e}")
            
            self.wfile.write(json.dumps(enquiries).encode('utf-8'))
        else:
            # Serve static files normally
            super().do_GET()

    def do_POST(self):
        # Handle POST /api/enquiry (save new enquiry)
        if self.path == '/api/enquiry':
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                
                # Check required fields
                name = data.get('name', '').strip()
                email = data.get('email', '').strip()
                subject = data.get('subject', '').strip()
                message = data.get('message', '').strip()
                
                if not name or not email or not subject or not message:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({"status": "error", "message": "Missing required fields."}).encode('utf-8'))
                    return
                
                # Create structured enquiry
                new_enquiry = {
                    "id": str(datetime.now().timestamp()),
                    "name": name,
                    "email": email,
                    "subject": subject,
                    "message": message,
                    "date": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                }
                
                # Load current database list
                enquiries = []
                if os.path.exists(DB_FILE):
                    try:
                        with open(DB_FILE, 'r', encoding='utf-8') as f:
                            content = f.read().strip()
                            if content:
                                enquiries = json.loads(content)
                    except Exception as e:
                        print(f"Warning: could not read {DB_FILE}, initializing clean list. {e}")
                
                enquiries.append(new_enquiry)
                
                # Save database list back to disk
                with open(DB_FILE, 'w', encoding='utf-8') as f:
                    json.dump(enquiries, f, indent=2, ensure_ascii=False)
                
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "success", "message": "Enquiry saved successfully."}).encode('utf-8'))
                
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "message": f"Server processing error: {str(e)}"}).encode('utf-8'))
        
        # Handle POST /api/enquiries/delete (delete enquiry)
        elif self.path == '/api/enquiries/delete':
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                enquiry_id = data.get('id', '').strip()
                
                if not enquiry_id:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    self.wfile.write(json.dumps({"status": "error", "message": "Missing enquiry ID."}).encode('utf-8'))
                    return
                
                # Load list and filter
                enquiries = []
                if os.path.exists(DB_FILE):
                    with open(DB_FILE, 'r', encoding='utf-8') as f:
                        content = f.read().strip()
                        if content:
                            enquiries = json.loads(content)
                
                filtered_enquiries = [e for e in enquiries if e.get('id') != enquiry_id]
                
                # Save list back
                with open(DB_FILE, 'w', encoding='utf-8') as f:
                    json.dump(filtered_enquiries, f, indent=2, ensure_ascii=False)
                
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "success", "message": "Enquiry deleted."}).encode('utf-8'))
                
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(json.dumps({"status": "error", "message": f"Server processing error: {str(e)}"}).encode('utf-8'))
        else:
            self.send_response(404)
            self.end_headers()

if __name__ == '__main__':
    # Force working directory to the script's directory so it serves workspace files correctly
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    # Enable socket re-use to prevent address already in use errors on rapid restarts
    socketserver.TCPServer.allow_reuse_address = True
    
    with socketserver.TCPServer(("", PORT), CustomHandler) as httpd:
        print(f"LeadsQResearch server running at: http://localhost:{PORT}")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nShutting down server.")
