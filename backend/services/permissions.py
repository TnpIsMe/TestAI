from typing import Optional, Callable, Sequence
from fastapi import Header, HTTPException, Depends


def get_current_user(
    x_user_id: Optional[str] = Header(None),
    x_user_name: Optional[str] = Header(None),
    x_user_role: Optional[str] = Header(None),
):
    """Resolver người dùng hiện tại dựa trên header (dùng cho kiểm tra vai trò).

    Mong đợi các header:
    - `X-User-Id` (số nguyên)
    - `X-User-Name`
    - `X-User-Role` (ví dụ: "teacher" hoặc "student")

    Đây là bản nhẹ để tích hợp nhanh; có thể thay bằng JWT/session thực tế sau.
    """
    if not x_user_id or not x_user_role:
        raise HTTPException(status_code=401, detail="Thiếu header xác thực")

    try:
        uid = int(x_user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Header X-User-Id không hợp lệ")

    return {"id": uid, "username": x_user_name or f"user{uid}", "role": x_user_role}


def require_roles(*roles: Sequence[str]) -> Callable:
    """Trả về dependency đảm bảo người dùng hiện tại có một trong các vai trò được cho."""

    def _dep(current_user=Depends(get_current_user)):
        if current_user.get("role") not in roles:
            raise HTTPException(status_code=403, detail="Không có quyền thực hiện thao tác này")
        return current_user

    return _dep


def require_self_or_role(allowed_roles: Sequence[str]) -> Callable:
    """Trả về dependency cho phép truy cập khi người dùng là chính họ (theo `user_id`) hoặc có vai trò cho phép.

    Dependency này dùng cho các endpoint có tham số đường dẫn `user_id`.
    """

    def _dep(user_id: int, current_user=Depends(get_current_user)):
        if current_user.get("id") == int(user_id):
            return current_user
        if current_user.get("role") in allowed_roles:
            return current_user
        raise HTTPException(status_code=403, detail="Không được phép")

    return _dep
