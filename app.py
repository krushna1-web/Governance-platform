import os
import qrcode
from flask import Flask, request, jsonify, render_template_string
from flask_cors import CORS
from models import db, User, Permit

app = Flask(__name__)
CORS(app) # Enable CORS for frontend integration

# Configure SQLite Database
basedir = os.path.abspath(os.path.dirname(__file__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'sarathi.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

# Ensure qrcodes directory exists
QR_CODE_DIR = os.path.join(basedir, 'static', 'qrcodes')
os.makedirs(QR_CODE_DIR, exist_ok=True)

with app.app_context():
    db.create_all()

# --- Utility Endpoints ---
@app.route('/api/users/create', methods=['POST'])
def create_user():
    data = request.json
    citizen_id = data.get('citizen_id')
    name = data.get('name')
    
    if not citizen_id or not name:
        return jsonify({"error": "citizen_id and name are required"}), 400
        
    user = User.query.filter_by(citizen_id=citizen_id).first()
    if user:
        return jsonify({"error": "User already exists", "user": user.to_dict()}), 400
        
    new_user = User(citizen_id=citizen_id, name=name)
    db.session.add(new_user)
    db.session.commit()
    
    return jsonify({"message": "User created", "user": new_user.to_dict()}), 201

# --- Permit Endpoints ---
@app.route('/api/permits/apply', methods=['POST'])
def apply_permit():
    data = request.json
    citizen_id = data.get('citizen_id')
    permit_type = data.get('permit_type')
    sector = data.get('sector')
    reason = data.get('reason')
    
    if not citizen_id or not permit_type:
        return jsonify({"error": "citizen_id and permit_type are required"}), 400
        
    user = User.query.filter_by(citizen_id=citizen_id).first()
    if not user:
        return jsonify({"error": "User not found"}), 404
        
    new_permit = Permit(
        user_id=user.id,
        permit_type=permit_type,
        sector=sector,
        reason=reason,
        status="Pending"
    )
    
    db.session.add(new_permit)
    db.session.commit()
    
    return jsonify({
        "message": "Permit application submitted successfully",
        "permit_id": new_permit.id
    }), 201

@app.route('/api/permits/status/<permit_id>', methods=['GET'])
def get_permit_status(permit_id):
    permit = Permit.query.get(permit_id)
    if not permit:
        return jsonify({"error": "Permit not found"}), 404
        
    return jsonify(permit.to_dict()), 200

@app.route('/api/permits/user/<citizen_id>', methods=['GET'])
def get_user_permits(citizen_id):
    user = User.query.filter_by(citizen_id=citizen_id).first()
    if not user:
        return jsonify({"error": "User not found"}), 404
        
    permits = Permit.query.filter_by(user_id=user.id).all()
    return jsonify([p.to_dict() for p in permits]), 200

@app.route('/api/permits/approve/<permit_id>', methods=['POST'])
def approve_permit(permit_id):
    permit = Permit.query.get(permit_id)
    if not permit:
        return jsonify({"error": "Permit not found"}), 404
        
    permit.status = "Approved"
    
    # Generate QR Code
    verification_link = f"http://localhost:5000/verify/{permit.id}"
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(verification_link)
    qr.make(fit=True)
    
    img = qr.make_image(fill_color="black", back_color="white")
    
    qr_filename = f"qr_{permit.id}.png"
    qr_filepath = os.path.join(QR_CODE_DIR, qr_filename)
    img.save(qr_filepath)
    
    permit.qr_code_path = f"/static/qrcodes/{qr_filename}"
    db.session.commit()
    
    return jsonify({
        "message": "Permit approved",
        "permit": permit.to_dict()
    }), 200

@app.route('/api/users/<citizen_id>/dashboard', methods=['GET'])
def get_user_dashboard(citizen_id):
    user = User.query.filter_by(citizen_id=citizen_id).first()
    if not user:
        return jsonify({"error": "User not found"}), 404
        
    permits = Permit.query.filter_by(user_id=user.id).all()
    
    return jsonify({
        "wallet_balance": user.wallet_balance,
        "citizenship_ranking": user.citizenship_ranking,
        "permits": [p.to_dict() for p in permits]
    }), 200

# --- Verification Endpoint ---
@app.route('/verify/<permit_id>', methods=['GET'])
def verify_permit(permit_id):
    permit = Permit.query.get(permit_id)
    if not permit:
        return "<h1>Invalid or missing permit ID</h1>", 404
        
    user = User.query.get(permit.user_id)
    
    # Simple HTML template for verification
    html = """
    <html>
    <head>
        <title>Permit Verification</title>
        <style>
            body { font-family: Arial, sans-serif; background-color: #f4f4f9; padding: 20px; }
            .card { background: white; padding: 20px; border-radius: 8px; box-shadow: 0 4px 8px rgba(0,0,0,0.1); max-width: 400px; margin: auto; }
            h2 { color: #333; }
            .status { font-weight: bold; color: green; }
            .pending { color: orange; }
        </style>
    </head>
    <body>
        <div class="card">
            <h2>Sarathi Permit Verification</h2>
            <p><strong>Citizen ID:</strong> {{ user.citizen_id }}</p>
            <p><strong>Name:</strong> {{ user.name }}</p>
            <p><strong>Permit Type:</strong> {{ permit.permit_type }}</p>
            <p><strong>Sector:</strong> {{ permit.sector }}</p>
            <p><strong>Status:</strong> <span class="{{ 'status' if permit.status == 'Approved' else 'pending' }}">{{ permit.status }}</span></p>
        </div>
    </body>
    </html>
    """
    return render_template_string(html, permit=permit, user=user)

# --- Chatbot API ---
@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
    message = data.get('message', '').lower()
    
    if not message:
        return jsonify({"error": "Message is required"}), 400
        
    bot_reply = ""
    if "hello" in message or "hi" in message:
        bot_reply = "Greetings, Citizen. I am Sarathi, your planetary administrative assistant. How may I assist you today?"
    elif "status" in message or "permit" in message:
        bot_reply = "You can check your permit status in the Dashboard or by providing your Permit ID here. Alternatively, apply for a new permit in the 'Quick Actions' menu."
    elif "help" in message or "form" in message:
        bot_reply = "I can help you apply for permits, check their status, and navigate the Sarathi system. Please state your query clearly."
    elif "priority" in message or "fee" in message:
        bot_reply = "Expedited processing is available for a priority fee of 50 NC Credits. Alternatively, you can provide additional verification documents to trigger an automatic review."
    elif "document" in message or "upload" in message:
        bot_reply = "Please navigate to the Permits portal to upload additional verification documents for your application."
    else:
        bot_reply = f"Processing your request regarding '{message}'... I have logged this query into the Nova Core database."
        
    return jsonify({"response": bot_reply}), 200

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5001)
