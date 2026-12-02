// 수학의 기준 온라인 강의실(Google Apps Script 웹앱) 주소.
// 강의실 배포 주소가 바뀌면 아래 CLASSROOM_URL 한 줄만 고칩니다.
// role 값은 로그인 화면의 안내 문구만 바꿉니다. 실제 역할은 강의실 서버가 계정으로 정합니다.
// 랜딩페이지는 링크만 걸고 인증을 처리하지 않습니다. 같은 탭으로 이동합니다(iframe 사용 안 함).
(function () {
  var CLASSROOM_URL = 'https://script.google.com/macros/s/AKfycbzGKyirh6NVqATE4PeqzXyEbszB8z0W9EWheloFB1M13QVfWmj8aRnv_RJ0PIbyGNh5/exec';
  var ROLES = { student: 1, teacher: 1 };
  var links = document.querySelectorAll('[data-classroom-role]');
  for (var i = 0; i < links.length; i++) {
    var role = links[i].getAttribute('data-classroom-role');
    if (ROLES[role]) links[i].href = CLASSROOM_URL + '?role=' + role;
  }
})();
