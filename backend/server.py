from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.responses import StreamingResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
from jose import jwt, JWTError
from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT, TA_LEFT

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    company_name: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    company_name: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class Client(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    email: EmailStr
    company: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClientCreate(BaseModel):
    name: str
    email: EmailStr
    company: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    description: Optional[str] = None
    price: float
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = None
    price: float

class InvoiceItem(BaseModel):
    product_id: str
    product_name: str
    description: Optional[str] = None
    quantity: int
    price: float
    total: float

class Invoice(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    invoice_number: str
    client_id: str
    client_name: str
    client_email: str
    client_address: Optional[str] = None
    items: List[InvoiceItem]
    subtotal: float
    tax_rate: float = 0
    tax_amount: float
    total: float
    notes: Optional[str] = None
    status: str = "pending"
    issue_date: datetime
    due_date: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class InvoiceCreate(BaseModel):
    client_id: str
    items: List[InvoiceItem]
    tax_rate: float = 0
    notes: Optional[str] = None
    issue_date: datetime
    due_date: datetime

class InvoiceUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None

class DashboardStats(BaseModel):
    total_invoices: int
    total_revenue: float
    pending_amount: float
    paid_amount: float
    total_clients: int
    recent_invoices: List[Invoice]

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return User(**user)

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    existing_user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt())
    
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        company_name=user_data.company_name
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hashed_password.decode('utf-8')
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    access_token = create_access_token(data={"sub": user.id})
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.post("/auth/login", response_model=Token)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not bcrypt.checkpw(credentials.password.encode('utf-8'), user['password'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    user_obj = User(**{k: v for k, v in user.items() if k != 'password'})
    access_token = create_access_token(data={"sub": user_obj.id})
    
    return Token(access_token=access_token, token_type="bearer", user=user_obj)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.post("/clients", response_model=Client)
async def create_client(client_data: ClientCreate, current_user: User = Depends(get_current_user)):
    client = Client(**client_data.model_dump(), user_id=current_user.id)
    client_dict = client.model_dump()
    client_dict['created_at'] = client_dict['created_at'].isoformat()
    await db.clients.insert_one(client_dict)
    return client

@api_router.get("/clients", response_model=List[Client])
async def get_clients(current_user: User = Depends(get_current_user)):
    clients = await db.clients.find({"user_id": current_user.id}, {"_id": 0}).to_list(1000)
    for client in clients:
        if isinstance(client.get('created_at'), str):
            client['created_at'] = datetime.fromisoformat(client['created_at'])
    return clients

@api_router.get("/clients/{client_id}", response_model=Client)
async def get_client(client_id: str, current_user: User = Depends(get_current_user)):
    client = await db.clients.find_one({"id": client_id, "user_id": current_user.id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    if isinstance(client.get('created_at'), str):
        client['created_at'] = datetime.fromisoformat(client['created_at'])
    return Client(**client)

@api_router.put("/clients/{client_id}", response_model=Client)
async def update_client(client_id: str, client_data: ClientCreate, current_user: User = Depends(get_current_user)):
    existing_client = await db.clients.find_one({"id": client_id, "user_id": current_user.id}, {"_id": 0})
    if not existing_client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    update_data = client_data.model_dump()
    await db.clients.update_one({"id": client_id}, {"$set": update_data})
    
    updated_client = await db.clients.find_one({"id": client_id}, {"_id": 0})
    if isinstance(updated_client.get('created_at'), str):
        updated_client['created_at'] = datetime.fromisoformat(updated_client['created_at'])
    return Client(**updated_client)

@api_router.delete("/clients/{client_id}")
async def delete_client(client_id: str, current_user: User = Depends(get_current_user)):
    result = await db.clients.delete_one({"id": client_id, "user_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Client not found")
    return {"message": "Client deleted successfully"}

@api_router.post("/products", response_model=Product)
async def create_product(product_data: ProductCreate, current_user: User = Depends(get_current_user)):
    product = Product(**product_data.model_dump(), user_id=current_user.id)
    product_dict = product.model_dump()
    product_dict['created_at'] = product_dict['created_at'].isoformat()
    await db.products.insert_one(product_dict)
    return product

@api_router.get("/products", response_model=List[Product])
async def get_products(current_user: User = Depends(get_current_user)):
    products = await db.products.find({"user_id": current_user.id}, {"_id": 0}).to_list(1000)
    for product in products:
        if isinstance(product.get('created_at'), str):
            product['created_at'] = datetime.fromisoformat(product['created_at'])
    return products

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str, current_user: User = Depends(get_current_user)):
    product = await db.products.find_one({"id": product_id, "user_id": current_user.id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if isinstance(product.get('created_at'), str):
        product['created_at'] = datetime.fromisoformat(product['created_at'])
    return Product(**product)

@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(product_id: str, product_data: ProductCreate, current_user: User = Depends(get_current_user)):
    existing_product = await db.products.find_one({"id": product_id, "user_id": current_user.id}, {"_id": 0})
    if not existing_product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    update_data = product_data.model_dump()
    await db.products.update_one({"id": product_id}, {"$set": update_data})
    
    updated_product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if isinstance(updated_product.get('created_at'), str):
        updated_product['created_at'] = datetime.fromisoformat(updated_product['created_at'])
    return Product(**updated_product)

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, current_user: User = Depends(get_current_user)):
    result = await db.products.delete_one({"id": product_id, "user_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}

@api_router.post("/invoices", response_model=Invoice)
async def create_invoice(invoice_data: InvoiceCreate, current_user: User = Depends(get_current_user)):
    client = await db.clients.find_one({"id": invoice_data.client_id, "user_id": current_user.id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    invoice_count = await db.invoices.count_documents({"user_id": current_user.id})
    invoice_number = f"INV-{str(invoice_count + 1).zfill(4)}"
    
    subtotal = sum(item.total for item in invoice_data.items)
    tax_amount = subtotal * (invoice_data.tax_rate / 100)
    total = subtotal + tax_amount
    
    invoice = Invoice(
        user_id=current_user.id,
        invoice_number=invoice_number,
        client_id=invoice_data.client_id,
        client_name=client['name'],
        client_email=client['email'],
        client_address=client.get('address'),
        items=invoice_data.items,
        subtotal=subtotal,
        tax_rate=invoice_data.tax_rate,
        tax_amount=tax_amount,
        total=total,
        notes=invoice_data.notes,
        issue_date=invoice_data.issue_date,
        due_date=invoice_data.due_date
    )
    
    invoice_dict = invoice.model_dump()
    invoice_dict['created_at'] = invoice_dict['created_at'].isoformat()
    invoice_dict['issue_date'] = invoice_dict['issue_date'].isoformat()
    invoice_dict['due_date'] = invoice_dict['due_date'].isoformat()
    invoice_dict['items'] = [item.model_dump() for item in invoice.items]
    
    await db.invoices.insert_one(invoice_dict)
    return invoice

@api_router.get("/invoices", response_model=List[Invoice])
async def get_invoices(current_user: User = Depends(get_current_user)):
    invoices = await db.invoices.find({"user_id": current_user.id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for invoice in invoices:
        if isinstance(invoice.get('created_at'), str):
            invoice['created_at'] = datetime.fromisoformat(invoice['created_at'])
        if isinstance(invoice.get('issue_date'), str):
            invoice['issue_date'] = datetime.fromisoformat(invoice['issue_date'])
        if isinstance(invoice.get('due_date'), str):
            invoice['due_date'] = datetime.fromisoformat(invoice['due_date'])
        invoice['items'] = [InvoiceItem(**item) for item in invoice['items']]
    return invoices

@api_router.get("/invoices/{invoice_id}", response_model=Invoice)
async def get_invoice(invoice_id: str, current_user: User = Depends(get_current_user)):
    invoice = await db.invoices.find_one({"id": invoice_id, "user_id": current_user.id}, {"_id": 0})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    if isinstance(invoice.get('created_at'), str):
        invoice['created_at'] = datetime.fromisoformat(invoice['created_at'])
    if isinstance(invoice.get('issue_date'), str):
        invoice['issue_date'] = datetime.fromisoformat(invoice['issue_date'])
    if isinstance(invoice.get('due_date'), str):
        invoice['due_date'] = datetime.fromisoformat(invoice['due_date'])
    invoice['items'] = [InvoiceItem(**item) for item in invoice['items']]
    
    return Invoice(**invoice)

@api_router.put("/invoices/{invoice_id}", response_model=Invoice)
async def update_invoice(invoice_id: str, invoice_data: InvoiceUpdate, current_user: User = Depends(get_current_user)):
    existing_invoice = await db.invoices.find_one({"id": invoice_id, "user_id": current_user.id}, {"_id": 0})
    if not existing_invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    update_data = {k: v for k, v in invoice_data.model_dump().items() if v is not None}
    if update_data:
        await db.invoices.update_one({"id": invoice_id}, {"$set": update_data})
    
    updated_invoice = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
    if isinstance(updated_invoice.get('created_at'), str):
        updated_invoice['created_at'] = datetime.fromisoformat(updated_invoice['created_at'])
    if isinstance(updated_invoice.get('issue_date'), str):
        updated_invoice['issue_date'] = datetime.fromisoformat(updated_invoice['issue_date'])
    if isinstance(updated_invoice.get('due_date'), str):
        updated_invoice['due_date'] = datetime.fromisoformat(updated_invoice['due_date'])
    updated_invoice['items'] = [InvoiceItem(**item) for item in updated_invoice['items']]
    
    return Invoice(**updated_invoice)

@api_router.delete("/invoices/{invoice_id}")
async def delete_invoice(invoice_id: str, current_user: User = Depends(get_current_user)):
    result = await db.invoices.delete_one({"id": invoice_id, "user_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return {"message": "Invoice deleted successfully"}

@api_router.get("/invoices/{invoice_id}/pdf")
async def download_invoice_pdf(invoice_id: str, current_user: User = Depends(get_current_user)):
    invoice = await db.invoices.find_one({"id": invoice_id, "user_id": current_user.id}, {"_id": 0})
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    user = await db.users.find_one({"id": current_user.id}, {"_id": 0})
    
    if isinstance(invoice.get('issue_date'), str):
        issue_date = datetime.fromisoformat(invoice['issue_date'])
    else:
        issue_date = invoice['issue_date']
    
    if isinstance(invoice.get('due_date'), str):
        due_date = datetime.fromisoformat(invoice['due_date'])
    else:
        due_date = invoice['due_date']
    
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
            
            * {{
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }}
            
            body {{
                font-family: 'Inter', sans-serif;
                color: #18181B;
                padding: 40px;
                background: #FFFFFF;
            }}
            
            .invoice-container {{
                max-width: 800px;
                margin: 0 auto;
            }}
            
            .header {{
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                margin-bottom: 48px;
                padding-bottom: 24px;
                border-bottom: 2px solid #E2E8F0;
            }}
            
            .company-info h1 {{
                font-size: 32px;
                font-weight: 800;
                color: #18181B;
                margin-bottom: 8px;
            }}
            
            .company-info p {{
                color: #64748B;
                font-size: 14px;
                line-height: 1.6;
            }}
            
            .invoice-info {{
                text-align: right;
            }}
            
            .invoice-number {{
                font-family: 'Courier New', monospace;
                font-size: 24px;
                font-weight: 700;
                color: #2563EB;
                margin-bottom: 8px;
            }}
            
            .invoice-dates {{
                font-size: 14px;
                color: #64748B;
                line-height: 1.8;
            }}
            
            .invoice-dates strong {{
                color: #18181B;
            }}
            
            .billing-section {{
                display: flex;
                justify-content: space-between;
                margin-bottom: 48px;
            }}
            
            .billing-box {{
                flex: 1;
            }}
            
            .billing-box h3 {{
                font-size: 12px;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: #64748B;
                margin-bottom: 12px;
            }}
            
            .billing-box p {{
                font-size: 14px;
                line-height: 1.6;
                color: #18181B;
            }}
            
            .billing-box .name {{
                font-weight: 600;
                font-size: 16px;
                margin-bottom: 4px;
            }}
            
            table {{
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 32px;
            }}
            
            thead {{
                background: #F8FAFC;
            }}
            
            th {{
                text-align: left;
                padding: 16px;
                font-size: 12px;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: #64748B;
                border-bottom: 2px solid #E2E8F0;
            }}
            
            th.right {{
                text-align: right;
            }}
            
            td {{
                padding: 16px;
                font-size: 14px;
                border-bottom: 1px solid #F1F5F9;
            }}
            
            td.right {{
                text-align: right;
                font-family: 'Courier New', monospace;
                font-weight: 500;
            }}
            
            .item-name {{
                font-weight: 600;
                color: #18181B;
                margin-bottom: 4px;
            }}
            
            .item-description {{
                font-size: 13px;
                color: #64748B;
            }}
            
            .totals-section {{
                display: flex;
                justify-content: flex-end;
                margin-bottom: 48px;
            }}
            
            .totals {{
                width: 300px;
            }}
            
            .total-row {{
                display: flex;
                justify-content: space-between;
                padding: 12px 0;
                font-size: 14px;
            }}
            
            .total-row.subtotal {{
                color: #64748B;
            }}
            
            .total-row.tax {{
                color: #64748B;
                border-bottom: 1px solid #E2E8F0;
                padding-bottom: 16px;
                margin-bottom: 16px;
            }}
            
            .total-row.final {{
                font-size: 20px;
                font-weight: 700;
                color: #18181B;
                padding-top: 16px;
                border-top: 2px solid #18181B;
            }}
            
            .total-row .amount {{
                font-family: 'Courier New', monospace;
            }}
            
            .notes-section {{
                margin-top: 48px;
                padding: 24px;
                background: #F8FAFC;
                border-radius: 8px;
            }}
            
            .notes-section h3 {{
                font-size: 12px;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
                color: #64748B;
                margin-bottom: 12px;
            }}
            
            .notes-section p {{
                font-size: 14px;
                line-height: 1.6;
                color: #18181B;
            }}
            
            .status-badge {{
                display: inline-block;
                padding: 6px 12px;
                border-radius: 20px;
                font-size: 12px;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }}
            
            .status-paid {{
                background: #DCFCE7;
                color: #166534;
                border: 1px solid #86EFAC;
            }}
            
            .status-pending {{
                background: #FEF3C7;
                color: #92400E;
                border: 1px solid #FCD34D;
            }}
            
            .status-overdue {{
                background: #FEE2E2;
                color: #991B1B;
                border: 1px solid #FCA5A5;
            }}
        </style>
    </head>
    <body>
        <div class="invoice-container">
            <div class="header">
                <div class="company-info">
                    <h1>{user.get('company_name') or user.get('full_name')}</h1>
                    <p>{user.get('email')}</p>
                </div>
                <div class="invoice-info">
                    <div class="invoice-number">{invoice['invoice_number']}</div>
                    <div class="invoice-dates">
                        <div><strong>Issue Date:</strong> {issue_date.strftime('%b %d, %Y')}</div>
                        <div><strong>Due Date:</strong> {due_date.strftime('%b %d, %Y')}</div>
                    </div>
                </div>
            </div>
            
            <div class="billing-section">
                <div class="billing-box">
                    <h3>Billed To</h3>
                    <p class="name">{invoice['client_name']}</p>
                    <p>{invoice['client_email']}</p>
                    {f'<p>{invoice["client_address"]}</p>' if invoice.get('client_address') else ''}
                </div>
                <div class="billing-box">
                    <h3>Status</h3>
                    <span class="status-badge status-{invoice['status']}">{invoice['status']}</span>
                </div>
            </div>
            
            <table>
                <thead>
                    <tr>
                        <th>Item</th>
                        <th class="right">Qty</th>
                        <th class="right">Price</th>
                        <th class="right">Total</th>
                    </tr>
                </thead>
                <tbody>
    """
    
    for item in invoice['items']:
        html_content += f"""
                    <tr>
                        <td>
                            <div class="item-name">{item['product_name']}</div>
                            {f'<div class="item-description">{item["description"]}</div>' if item.get('description') else ''}
                        </td>
                        <td class="right">{item['quantity']}</td>
                        <td class="right">${item['price']:.2f}</td>
                        <td class="right">${item['total']:.2f}</td>
                    </tr>
        """
    
    html_content += f"""
                </tbody>
            </table>
            
            <div class="totals-section">
                <div class="totals">
                    <div class="total-row subtotal">
                        <span>Subtotal</span>
                        <span class="amount">${invoice['subtotal']:.2f}</span>
                    </div>
                    <div class="total-row tax">
                        <span>Tax ({invoice['tax_rate']}%)</span>
                        <span class="amount">${invoice['tax_amount']:.2f}</span>
                    </div>
                    <div class="total-row final">
                        <span>Total</span>
                        <span class="amount">${invoice['total']:.2f}</span>
                    </div>
                </div>
            </div>
            
            {f'''<div class="notes-section">
                <h3>Notes</h3>
                <p>{invoice['notes']}</p>
            </div>''' if invoice.get('notes') else ''}
        </div>
    </body>
    </html>
    """
    
    font_config = FontConfiguration()
    pdf_bytes = HTML(string=html_content).write_pdf(font_config=font_config)
    
    pdf_stream = BytesIO(pdf_bytes)
    
    return StreamingResponse(
        pdf_stream,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={invoice['invoice_number']}.pdf"}
    )

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    invoices = await db.invoices.find({"user_id": current_user.id}, {"_id": 0}).to_list(10000)
    
    total_invoices = len(invoices)
    total_revenue = sum(inv['total'] for inv in invoices)
    pending_amount = sum(inv['total'] for inv in invoices if inv['status'] == 'pending')
    paid_amount = sum(inv['total'] for inv in invoices if inv['status'] == 'paid')
    
    total_clients = await db.clients.count_documents({"user_id": current_user.id})
    
    recent_invoices_data = await db.invoices.find({"user_id": current_user.id}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    
    recent_invoices = []
    for invoice in recent_invoices_data:
        if isinstance(invoice.get('created_at'), str):
            invoice['created_at'] = datetime.fromisoformat(invoice['created_at'])
        if isinstance(invoice.get('issue_date'), str):
            invoice['issue_date'] = datetime.fromisoformat(invoice['issue_date'])
        if isinstance(invoice.get('due_date'), str):
            invoice['due_date'] = datetime.fromisoformat(invoice['due_date'])
        invoice['items'] = [InvoiceItem(**item) for item in invoice['items']]
        recent_invoices.append(Invoice(**invoice))
    
    return DashboardStats(
        total_invoices=total_invoices,
        total_revenue=total_revenue,
        pending_amount=pending_amount,
        paid_amount=paid_amount,
        total_clients=total_clients,
        recent_invoices=recent_invoices
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
