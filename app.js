(() => {
  const tg = window.Telegram?.WebApp;
  if (tg) { tg.ready(); tg.expand(); }

  const symbols = [
    { id: 'cherry', icon: '🍒', chance: 32, payout: 5 },
    { id: 'lemon', icon: '🍋', chance: 30, payout: 8 },
    { id: 'bar', icon: 'BAR', chance: 23, payout: 15 },
    { id: 'seven', icon: '7️⃣', chance: 15, payout: 35 },
  ];
  const byId = Object.fromEntries(symbols.map(s => [s.id, s]));
  const balanceEl = document.querySelector('#balance');
  const reels = [0, 1, 2].map(i => document.querySelector(`#reel${i}`));
  const button = document.querySelector('#spinButton');
  const lever = document.querySelector('#lever');
  const message = document.querySelector('#machineMessage');
  const toast = document.querySelector('#toast');
  const confetti = document.querySelector('#confetti');
  const storeKey = 'golden-chance-save-v1';
  let busy = false;
  let toastTimer;

  function localDay() {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  }
  function readSave() {
    try { return JSON.parse(localStorage.getItem(storeKey)) || {}; } catch { return {}; }
  }
  const save = readSave();
  let balance = Number.isFinite(save.balance) ? Math.max(0, Math.floor(save.balance)) : 50;
  let claimedDay = save.claimedDay || localDay();
  if (claimedDay !== localDay()) {
    balance += 50;
    claimedDay = localDay();
    announce('Ежедневный бонус +50 монет уже на балансе!');
  }
  function persist() {
    localStorage.setItem(storeKey, JSON.stringify({ balance, claimedDay }));
    balanceEl.textContent = balance;
    button.disabled = busy || balance < 1;
  }
  function announce(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
  }
  function randomSymbol() {
    const roll = Math.random() * 100;
    let total = 0;
    return symbols.find(symbol => (total += symbol.chance) >= roll) || symbols[0];
  }
  function renderSymbol(el, symbol) {
    el.textContent = symbol.icon;
    el.classList.toggle('is-bar', symbol.id === 'bar');
    el.classList.toggle('is-seven', symbol.id === 'seven');
  }
  function burst() {
    confetti.replaceChildren();
    const colors = ['#ffda75', '#f34e35', '#f8ead0', '#70b875', '#c69aff', '#f6a844'];
    for (let side of [-1, 1]) {
      for (let i = 0; i < 27; i++) {
        const bit = document.createElement('i');
        const angle = (Math.random() * 1.15 - .575) + (side < 0 ? Math.PI : 0);
        const distance = 55 + Math.random() * 150;
        bit.style.left = side < 0 ? '45%' : '55%';
        bit.style.setProperty('--x', `${Math.cos(angle) * distance}px`);
        bit.style.setProperty('--y', `${Math.sin(angle) * distance - 35}px`);
        bit.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
        bit.style.setProperty('--c', colors[Math.floor(Math.random() * colors.length)]);
        bit.style.animationDelay = `${Math.random() * 100}ms`;
        confetti.append(bit);
      }
    }
    document.querySelector('.machine-wrap').classList.add('win');
    setTimeout(() => document.querySelector('.machine-wrap').classList.remove('win'), 1000);
    setTimeout(() => confetti.replaceChildren(), 1500);
  }
  function spin() {
    if (busy) return;
    if (balance < 1) { announce('Монеты закончились. Загляни завтра за бонусом!'); return; }
    busy = true;
    balance--;
    persist();
    message.textContent = 'КРУТИМ…';
    lever.classList.add('pulled');
    setTimeout(() => lever.classList.remove('pulled'), 240);
    reels.forEach(reel => reel.classList.add('spinning'));
    const results = [randomSymbol(), randomSymbol(), randomSymbol()];
    [650, 1050, 1450].forEach((delay, index) => {
      setTimeout(() => {
        reels[index].classList.remove('spinning');
        renderSymbol(reels[index], results[index]);
        if (index === 2) finish(results);
      }, delay);
    });
  }
  function finish(results) {
    const won = results.every(symbol => symbol.id === results[0].id);
    if (won) {
      const payout = byId[results[0].id].payout;
      balance += payout;
      message.textContent = results[0].id === 'seven' ? 'ДЖЕКПОТ!' : 'ПОБЕДА!';
      announce(`Три в ряд! +${payout} монет`);
      burst();
    } else {
      message.textContent = 'ЕЩЁ ПОПЫТКА';
      const pair = results.find((symbol, index) => results.indexOf(symbol) !== index);
      if (pair) announce('Почти! Ещё один символ — и выигрыш.');
    }
    busy = false;
    persist();
  }

  button.addEventListener('click', spin);
  lever.addEventListener('click', spin);
  persist();
})();
