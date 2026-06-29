# 한 방 탈출 (Room Escape)

기획서 기반 포인트 앤 클릭 탈출 게임 MVP입니다.

## 실행 방법

```bash
cd CURSOR/room-escape
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 을 엽니다.

## 빌드

```bash
npm run build
npm run preview
```

`dist/` 폴더를 정적 호스팅하거나 `npm run preview`로 확인할 수 있습니다.

## 플레이 방법

1. 방 안 오브젝트를 클릭해 조사합니다.
2. 빨간 책에서 **작은 열쇠**를 얻습니다.
3. 작은 열쇠로 **책상 서랍**을 엽니다.
4. **그림**을 두 번 클릭해 숫자 **7391**을 확인합니다.
5. **금고**에 비밀번호를 입력해 **큰 열쇠**를 얻습니다.
6. 큰 열쇠로 **문**을 열고 탈출합니다.

힌트는 최대 3회 사용할 수 있습니다.

## 기술 스택

- Vite + TypeScript
- HTML / CSS (DOM)
- localStorage (클리어 기록)

## 기획서

`design/GDD-한방탈출-MVP.md` 참고
