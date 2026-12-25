/** Quita el logo que se ve mientras llega la app (index.html). Si la pantalla está aún bajándose
 *  (`data-espera`, en MainLayout), espera a que llegue: del logo se pasa a la pantalla entera */
export const quitaArranque = () => { if (!document.querySelector('[data-espera]')) document.getElementById('arranque')?.remove(); };
