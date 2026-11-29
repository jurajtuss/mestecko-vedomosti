"use strict";
// Older mobile web views can still use the same local save and controls.
if (!Object.hasOwn) {
  Object.defineProperty(Object,"hasOwn",{configurable:true,writable:true,
    value:(object,key)=>Object.prototype.hasOwnProperty.call(object,key)});
}
if (!Element.prototype.replaceChildren) {
  Object.defineProperty(Element.prototype,"replaceChildren",{configurable:true,writable:true,
    value:function(...children){this.textContent="";this.append(...children);}});
}
