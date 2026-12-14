export function ui(input, apply, save, write) {
  const dialog = document.querySelector('#options'),
    select = document.querySelector('#quality')
  document.querySelector('#settings').onclick = () => {
    input.reset()
    dialog.showModal()
  }
  dialog.onclose = input.reset
  select.value = save.quality
  select.onchange = () => {
    save.quality = select.value
    write()
    apply(select.value)
  }
  apply(select.value)
  return dialog
}
