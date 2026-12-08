const programTabs = [...document.querySelectorAll('.program-tabs [role="tab"]')];
function selectProgram(tab) {
  for (const item of programTabs) {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  }
}
for (const tab of programTabs) {
  tab.addEventListener('click', () => selectProgram(tab));
  tab.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? programTabs.length - 1 :
      (programTabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + programTabs.length) % programTabs.length;
    selectProgram(programTabs[index]);
    programTabs[index].focus();
  });
}
