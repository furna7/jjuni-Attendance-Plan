/* Firebase 웹 앱 설정값을 아래에 붙여 넣으세요.
   Firebase 콘솔 → 프로젝트 설정(톱니바퀴) → 일반 → 내 앱 → SDK 설정 및 구성 → 'Config' 에 나오는 값입니다.
   이 값은 공개되어도 되는 식별 정보이며, 실제 데이터 보호는 firestore.rules(보안 규칙)가 담당합니다. */
window.NH_CONFIG = {
  firebase: {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
  }
};
