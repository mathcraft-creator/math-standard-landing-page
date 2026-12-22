const input = document.querySelector('#guide input');
if (input) {
  const buttons = document.querySelectorAll('#guide button');
  function filter(level) {
    let count = 0;
    const query = input.value.replace(/\s|학교$/g,'');
    for (const button of buttons) button.setAttribute('aria-pressed',button.textContent === level);
    for (const card of document.querySelectorAll('[data-level]')) {
      card.hidden = !(level === '전체' || level === card.dataset.level) || !card.dataset.name.includes(query);
      if (!card.hidden) count++;
    }
    document.querySelector('#guide [role=status]').textContent = count ? count+'개 학교' : '일치하는 학교가 없습니다.';
  }
  for (const button of buttons) button.onclick = () => filter(button.textContent);
  input.oninput = () => filter(document.querySelector('#guide [aria-pressed=true]').textContent);
  filter(location.hash==='#elementary'?'초등':'전체');
}
