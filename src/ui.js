export function ui(input, apply) {
  const dialog = document.querySelector('dialog'),
    select = document.querySelector('#quality')
  document.querySelector('#settings').onclick = () => {
    input.reset()
    dialog.showModal()
  }
  dialog.onclose = input.reset
  select.onchange = () => apply(select.value)
  apply(select.value)
  return dialog
}
