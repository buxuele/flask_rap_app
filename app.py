from flask import Flask, render_template, request, jsonify, send_file
import os
import uuid
from werkzeug.utils import secure_filename

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 100 * 1024 * 1024  # 100MB max file size

# Create necessary directories
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

@app.route('/')
def index():
    """Serve main interface"""
    return render_template('index.html')



@app.route('/upload', methods=['POST'])
def upload_file():
    """Handle file uploads"""
    try:
        # Check if file is present in request
        if 'file' not in request.files:
            return jsonify({
                'status': 'error',
                'message': '请选择一个文件上传'
            }), 400
        
        file = request.files['file']
        
        # Check if file is selected
        if file.filename == '':
            return jsonify({
                'status': 'error',
                'message': 'No file selected'
            }), 400
        
        # Validate file format
        allowed_extensions = {'mp3', 'mp4', 'wav', 'm4a'}
        if not file.filename:
            return jsonify({
                'status': 'error',
                'message': 'Invalid filename'
            }), 400
            
        file_extension = file.filename.rsplit('.', 1)[1].lower() if '.' in file.filename else ''
        if file_extension not in allowed_extensions:
            return jsonify({
                'status': 'error',
                'message': f'Unsupported file format. Supported formats: {", ".join(allowed_extensions).upper()}'
            }), 400
        
        # Generate unique file ID and save file
        file_id = str(uuid.uuid4())
        filename = secure_filename(file.filename)
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], f"{file_id}_{filename}")
        file.save(file_path)
        
        return jsonify({
            'status': 'success',
            'message': 'File uploaded successfully',
            'fileId': file_id,
            'filename': filename
        })
        
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': f'Upload failed: {str(e)}'
        }), 500



@app.route('/media/<file_id>')
def serve_media(file_id):
    """Serve uploaded media files"""
    try:
        # Find file with matching ID prefix
        for filename in os.listdir(app.config['UPLOAD_FOLDER']):
            if filename.startswith(file_id):
                file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
                if os.path.exists(file_path):
                    return send_file(file_path)
        
        return jsonify({'error': 'File not found'}), 404
        
    except Exception as e:
        return jsonify({'error': f'Failed to serve media: {str(e)}'}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)