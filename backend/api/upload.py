import shutil
import os
from uuid import uuid4
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, Path, Body
from typing import Optional, List
from sqlalchemy.orm import Session
from fastapi import Depends

from agents.content_agent import content_agent
from db.database import get_db
from db.models import Document
from services.permissions import require_roles
from fastapi.responses import FileResponse

router = APIRouter()


#Hàm phụ trợ: Kiểm tra đuôi file hợp lệ
def validate_file_extension(filename: str):
    allowed_extensions = {".pdf", ".docx", ".doc", ".pptx", ".txt"}
    ext = os.path.splitext(filename)[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail=f"File không hỗ trợ. Chỉ nhận: {', '.join(allowed_extensions)}")


@router.post("/analyze-subject")
async def analyze_document_subject(file: UploadFile = File(...)):
    # 1. Check đuôi file ngay lập tức
    validate_file_extension(file.filename)

    temp_dir = "temp_uploads"
    os.makedirs(temp_dir, exist_ok=True)

    # 2. Xử lý tên file an toàn (giữ nguyên đuôi file)
    safe_filename = file.filename.replace(" ", "_")
    file_path = os.path.join(temp_dir, safe_filename)

    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Gọi Agent
        suggested_subject = content_agent.quick_analyze(file_path)

        return {
            "suggested_subject": suggested_subject,
            "filename": file.filename,
        }
    except HTTPException as he:
        raise he  # Ném lại lỗi 400 nếu sai đuôi file
    except Exception as e:
        print(f"❌ Lỗi: {str(e)}")
        raise HTTPException(status_code=500, detail="Lỗi xử lý file")
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    manual_subject: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user = Depends(require_roles("teacher")),
):
    # Check đuôi file
    validate_file_extension(file.filename)

    # Lưu file vào thư mục uploads với tên duy nhất
    uploads_dir = "uploads"
    os.makedirs(uploads_dir, exist_ok=True)

    safe_filename = file.filename.replace(" ", "_")
    unique_name = f"{uuid4().hex}_{safe_filename}"
    file_path = os.path.join(uploads_dir, unique_name)

    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        if manual_subject and manual_subject != "Tự động nhận diện":
            result = content_agent.process_file(file_path, manual_subject=manual_subject)
        else:
            result = content_agent.process_file(file_path)

        if result and result.get("success"):
            # Lưu metadata vào DB
            try:
                size = os.path.getsize(file_path)
                file_ext = os.path.splitext(safe_filename)[1].lower()
                doc = Document(
                    title=safe_filename,
                    filename=unique_name,
                    subject=result.get("subject", "Khác"),
                    file_type=file_ext,
                    size=size,
                    description=None,
                    uploader=str(current_user.get("username") if current_user else "unknown"),
                )
                db.add(doc)
                db.commit()
            except Exception as e:
                print(f"⚠️ Không lưu được metadata vào DB: {e}")
                db.rollback()

            return {
                "filename": safe_filename,
                "stored_name": unique_name,
                "subject": result.get("subject", "Khác"),
                "message": f"✅ Đã nạp thành công tài liệu môn {result.get('subject')}",
            }
        else:
            # Nếu agent xử lý thất bại -> xóa file đã lưu
            if os.path.exists(file_path):
                os.remove(file_path)
            raise HTTPException(status_code=500, detail="Lỗi xử lý nội dung")

    except Exception as e:
        print(f"❌ Lỗi: {str(e)}")
        # Nếu lỗi -> xóa file nếu đã lưu
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/list")
def list_documents(db: Session = Depends(get_db), current_user = Depends(require_roles("teacher"))):
    """Danh sách tài liệu đã upload (chỉ giáo viên).
    Trả về các metadata để giao diện hiển thị.
    """
    docs = db.query(Document).filter_by(is_active=True).order_by(Document.uploaded_at.desc()).all()
    result = []
    for d in docs:
        result.append({
            "id": d.id,
            "title": d.title,
            "subject": d.subject,
            "uploader": d.uploader,
            "uploaded_at": d.uploaded_at.isoformat() if d.uploaded_at else None,
            "size": d.size,
            "stored_name": d.filename,
            "file_type": d.file_type,
        })
    return result


@router.delete("/{doc_id}")
def delete_document(doc_id: int = Path(...), db: Session = Depends(get_db), current_user = Depends(require_roles("teacher"))):
    """Gỡ tài liệu: đánh dấu inactive và xóa file vật lý nếu tồn tại."""
    doc = db.query(Document).filter_by(id=doc_id, is_active=True).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Tài liệu không tồn tại")

    uploads_dir = "uploads"
    file_path = os.path.join(uploads_dir, doc.filename)
    try:
        # xóa file vật lý nếu có
        if os.path.exists(file_path):
            os.remove(file_path)

        # đánh dấu inactive
        doc.is_active = False
        db.add(doc)
        db.commit()
        return {"success": True, "message": "Đã gỡ tài liệu"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/download/{stored_name}")
def download_document(stored_name: str = Path(...), db: Session = Depends(get_db), current_user = Depends(require_roles("teacher"))):
    uploads_dir = "uploads"
    file_path = os.path.join(uploads_dir, stored_name)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File không tồn tại")
    return FileResponse(path=file_path, filename=stored_name)