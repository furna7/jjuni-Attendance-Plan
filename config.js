/* Firebase 웹 앱 설정값을 아래에 붙여 넣으세요.
   Firebase 콘솔 → 프로젝트 설정(톱니바퀴) → 일반 → 내 앱 → SDK 설정 및 구성 → 'Config' 에 나오는 값입니다.
   이 값은 공개되어도 되는 식별 정보이며, 실제 데이터 보호는 firestore.rules(보안 규칙)가 담당합니다. */
<script type="module">
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
  import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  // For Firebase JS SDK v7.20.0 and later, measurementId is optional
  const firebaseConfig = {
    apiKey: "AIzaSyCl-UwTFmdLgWp0DhqDz8WEqddisZh_tfM",
    authDomain: "attendance-plan-c7aa3.firebaseapp.com",
    projectId: "attendance-plan-c7aa3",
    storageBucket: "attendance-plan-c7aa3.firebasestorage.app",
    messagingSenderId: "895583179239",
    appId: "1:895583179239:web:17ed94d25d9615ffd92d42",
    measurementId: "G-HW9TBP65WH"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
  const analytics = getAnalytics(app);
</script>
