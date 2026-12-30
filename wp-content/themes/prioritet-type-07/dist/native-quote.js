import {initRequestForm} from './request-form.js';

// Use the original request controller whenever it is already mounted.
// Other pages receive the same form template and its original validator.
let fallback;
async function controller() {
  if (window.PrioritetQuoteApi) return window.PrioritetQuoteApi;
  if (window.PrioritetCatalogReady) {
    try { return (await window.PrioritetCatalogReady).request; } catch {}
  }
  if (fallback) return fallback;
  fallback = (async () => {
    const url = new URL('catalog/index.html',window.OFFLINE_ROOT);
    const response = await fetch(url);
    const doc = new DOMParser().parseFromString(await response.text(),'text/html');
    const original = doc.querySelector('dialog#request');
    if (!original) throw new Error('Request template is unavailable');
    const dialog = original.cloneNode(true);
    const ids = new Map([...dialog.querySelectorAll('[id]')].map(node => [node.id,'pro-native-'+node.id]));
    ids.set(dialog.id,'pro-native-request');
    for (const node of [dialog,...dialog.querySelectorAll('*')]) {
      if (node.id) node.id = ids.get(node.id);
      for (const attribute of ['aria-labelledby','aria-describedby','aria-controls','for']) {
        const value = node.getAttribute(attribute);
        if (value) node.setAttribute(attribute,value.split(/\s+/).map(id => ids.get(id)||id).join(' '));
      }
    }
    const form = dialog.querySelector('form');
    form.removeAttribute('data-prioritet-validated');
    const reset = initRequestForm(form);
    document.body.append(dialog);
    let paused;
    dialog.querySelector('.home-search__close').onclick = () => dialog.close();
    dialog.addEventListener('close',() => { paused?.start(); paused=null; });
    dialog.addEventListener('click',event => {
      if (event.target!==dialog) return;
      const box=dialog.getBoundingClientRect();
      if (event.clientY<box.top || event.clientY>box.bottom || event.clientX<box.left || event.clientX>box.right) dialog.close();
    });
    return {
      open({models=[],variant=''}) {
        if (dialog.open) return;
        dialog.querySelector('h2').textContent='Запрос коммерческого предложения';
        const model=models[0];
        const designation=dialog.querySelector('.machine-model');
        designation.hidden=!model;
        designation.querySelector('span').textContent=model?.name||'';
        designation.querySelector('.machine-model__chassis').textContent=model?'[ '+model.base+' ]':'';
        const equipment=dialog.querySelector('[data-configuration]');
        equipment.hidden=!variant;
        equipment.textContent=variant;
        dialog.querySelector('.feedback__response').hidden=!model&&!variant;
        form.elements.purpose.value='КП';
        form.elements.model.value=model?.name||'';
        form.elements.chassis.value=model?.base||'';
        form.elements.configuration.value=variant;
        form.elements.message.placeholder='Какая техника нужна, количество, город и срок поставки';
        reset();
        if(window.lenis&&!window.lenis.isStopped){paused=window.lenis;paused.stop();}
        dialog.showModal();
        dialog.scrollTop=0;
      }
    };
  })();
  return fallback;
}

window.PrioritetOpenQuote=async context=>{
  const api=await controller();
  const match=context?.match(/^(.*?)\s*\[\s*(.*?)\s*\]\s*$/);
  const models=match?[{key:context,name:match[1].trim(),base:match[2].trim()}]:[];
  api.open({doc:'КП',models,variant:context&&!match?context:undefined});
  const dialog=[...document.querySelectorAll('dialog[open]')].find(node=>node.querySelector('form.form--request'));
  if (dialog && context && !match) dialog.querySelector('[data-configuration]').textContent=context;
};
