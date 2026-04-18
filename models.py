from flask_sqlalchemy import SQLAlchemy
import uuid

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    citizen_id = db.Column(db.String(50), unique=True, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    wallet_balance = db.Column(db.Float, default=42850.00)
    citizenship_ranking = db.Column(db.String(50), default="A+ GRADE")
    
    permits = db.relationship('Permit', backref='user', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'citizen_id': self.citizen_id,
            'name': self.name,
            'wallet_balance': self.wallet_balance,
            'citizenship_ranking': self.citizenship_ranking
        }

class Permit(db.Model):
    __tablename__ = 'permits'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    permit_type = db.Column(db.String(100), nullable=False)
    sector = db.Column(db.String(50), nullable=True)
    reason = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(50), default='Pending') # Pending, Under Review, Approved, Rejected
    qr_code_path = db.Column(db.String(255), nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'permit_type': self.permit_type,
            'sector': self.sector,
            'reason': self.reason,
            'status': self.status,
            'qr_code_path': self.qr_code_path
        }
