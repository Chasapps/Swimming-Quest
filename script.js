
async function loadPools(){
  const res = await fetch('pools.json');
  const data = await res.json();
  return data;
}
function loadState(){
  try{ return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); }catch{return {}}
}
function saveState(state){
  try{ localStorage.setItem(LS_KEY, JSON.stringify(state)); }catch{}
}
function render(pools){
  const state = loadState();
  const grid = document.getElementById('grid');
  const tpl = document.getElementById('cardTpl');
  grid.innerHTML = '';

  const q = (document.getElementById('searchBox').value || '').toLowerCase();
  const type = document.getElementById('typeFilter').value || '';
  const filtered = pools.filter(p => {
    const matchQ = !q || p.name.toLowerCase().includes(q) || p.suburb.toLowerCase().includes(q);
    const matchT = !type || p.type === type;
    return matchQ && matchT;
  });

  filtered.forEach(p => {
    const st = state[p.id] || {};
    const node = tpl.content.cloneNode(true);
    node.querySelector('.name').textContent = p.name;
    node.querySelector('.pill-type').textContent = p.type;
    node.querySelector('.suburb').textContent = p.suburb;
    node.querySelector('.notes').textContent = p.notes || '';

    const box = node.querySelector('.visitBox');
    const date = node.querySelector('.visitDate');
    const rating = node.querySelector('.rating');
    const notes = node.querySelector('.userNotes');

    box.checked = !!st.visited;
    date.value = st.date || '';
    rating.value = st.rating || '';
    notes.value = st.notes || '';

    const save = () => {
      const cur = loadState();
      cur[p.id] = {
        visited: box.checked,
        date: date.value || '',
        rating: rating.value || '',
        notes: notes.value || ''
      };
      saveState(cur);
      updateProgress(pools);
    };

    box.addEventListener('change', save);
    date.addEventListener('change', save);
    rating.addEventListener('change', save);
    notes.addEventListener('change', save);
    grid.appendChild(node);
  });

  updateProgress(pools);
}

function updateProgress(pools){
  const state = loadState();
  const total = pools.length;
  const visited = pools.filter(p => state[p.id]?.visited).length;
  const pct = total ? Math.round((visited/total)*100) : 0;
  document.getElementById('progressLabel').textContent = `${visited} / ${total} visited`;
  document.getElementById('progressBar').style.width = pct + '%';
}

function exportProgress(){
  const state = loadState();
  const blob = new Blob([JSON.stringify(state, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'harbour_pools_progress.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function importProgress(file){
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const obj = JSON.parse(reader.result);
      saveState(obj);
      init();
    }catch(e){ alert('Could not import JSON'); }
  };
  reader.readAsText(file);
}

function init(){
  fetch('pools.json').then(r => r.json()).then(pools => {
    document.getElementById('searchBox').addEventListener('input', () => render(pools));
    document.getElementById('typeFilter').addEventListener('change', () => render(pools));
    document.getElementById('exportBtn').addEventListener('click', exportProgress);
    document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
    document.getElementById('importFile').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0]; if (f) importProgress(f);
    });
    document.getElementById('resetBtn').addEventListener('click', () => {
      if (confirm('Reset all progress?')) { localStorage.removeItem(LS_KEY); render(pools); }
    });
    document.getElementById('printBtn').addEventListener('click', () => window.print());
    render(pools);
  });
}

document.addEventListener('DOMContentLoaded', init);
