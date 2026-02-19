# backend/api/adaptive.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from db.database import get_db
from agents.adaptive_agent import AdaptiveAgent
from typing import Optional

class LessonStartRequest(BaseModel):
    subject: str
    num_questions: Optional[int] = 8
    topic: Optional[str] = None


class LessonAnswerRequest(BaseModel):
    session_id: str
    answer: str

router = APIRouter()

# --- MODEL DỮ LIỆU ---
class TutorChatRequest(BaseModel):
    subject: str
    message: str
    roadmap_context: str 

# --- PHÂN TÍCH LỖI SAI & ĐỀ XUẤT LỘ TRÌNH ---
@router.get("/recommend/{subject}")
def get_learning_recommendation(subject: str, db: Session = Depends(get_db)):
    """
    API điều phối: Gọi Adaptive Agent để phân tích lỗi từ Database và tạo lộ trình.
    """
    try:
        # Khởi tạo Agent
        agent = AdaptiveAgent(db)
        
        # Gọi logic xử lý từ Agent
        result = agent.generate_learning_path(subject)
        
        if not result:
            return {
                "analysis": "Hệ thống ghi nhận bạn có lỗ hổng kiến thức cần ôn tập lại.",
                "roadmap": ["Xem lại lý thuyết chương này", "Làm lại bài kiểm tra để AI đánh giá lại"]
            }
            
        return result

    except Exception as e:
        print(f"❌ LỖI API RECOMMEND: {str(e)}")
        raise HTTPException(status_code=500, detail="Không thể tạo lộ trình học tập lúc này.")

# --- CHAT VỚI GIA SƯ ---
@router.post("/chat")
def chat_with_adaptive_tutor(req: TutorChatRequest, db: Session = Depends(get_db)):
    """
    API điều phối: Gọi Adaptive Agent để chat với ngữ cảnh cá nhân hóa.
    """
    try:
        # Khởi tạo Agent
        agent = AdaptiveAgent(db)
        
        # Sử dụng hàm chat chuyên sâu của Agent
        response = agent.chat_with_tutor(
            subject=req.subject, 
            user_message=req.message, 
            roadmap_context=req.roadmap_context
        )
        
        return {"reply": response}
        
    except Exception as e:
        print(f"❌ LỖI API CHAT: {str(e)}")
        return {"reply": "Gia sư AI đang gặp sự cố kết nối, vui lòng thử lại sau."}


# --- LESSON-STYLE Q&A FLOW ---
@router.post("/lesson/start")
def start_lesson(req: LessonStartRequest, db: Session = Depends(get_db)):
    try:
        agent = AdaptiveAgent(db)
        result = agent.generate_lesson(subject=req.subject, num_questions=req.num_questions, topic=req.topic)
        if not result.get('session_id'):
            raise HTTPException(status_code=500, detail=result.get('error', 'Không thể tạo bài học'))
        return {"session_id": result['session_id'], "first_question": result['first_question']}
    except Exception as e:
        print(f"❌ LỖI API LESSON START: {e}")
        raise HTTPException(status_code=500, detail="Không thể bắt đầu bài học lúc này")


@router.post("/lesson/answer")
def lesson_answer(req: LessonAnswerRequest, db: Session = Depends(get_db)):
    try:
        agent = AdaptiveAgent(db)
        result = agent.evaluate_answer(session_id=req.session_id, student_answer=req.answer)
        if result.get('error'):
            raise HTTPException(status_code=400, detail=result.get('error'))
        return result
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ LỖI API LESSON ANSWER: {e}")
        raise HTTPException(status_code=500, detail="Không thể xử lý câu trả lời lúc này")