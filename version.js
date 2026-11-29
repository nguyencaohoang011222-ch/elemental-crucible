// Phiên bản luật chơi dùng cho bảng xếp hạng: mỗi bản đổi cân bằng lớn thì tăng GAME_VERSION và thêm vào đầu BOARD_VERSIONS.
export const GAME_VERSION = '0.2';
export const BOARD_VERSIONS = ['0.2', '0.1'];   // mới nhất đứng đầu
// lượt lưu dở: giữ phiên bản lúc bắt đầu (bản lưu từ trước khi có cấp tướng thuộc 0.1)
export const runVersion = save => save.gv || (save.heroLv ? '0.2' : '0.1');
