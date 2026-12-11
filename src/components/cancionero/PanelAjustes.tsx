import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CopyPlus, History, Maximize, Pencil, Play, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { Switch } from '../ui/switch';
import { Paso, Segmentado } from './Controles';
import { useUnaColumna } from '../../hooks/useUnaColumna';
import { INTRO, minutos, segundosAlRitmo } from '../../lib/cantar';
import type { AjustesCancion } from '../../types/cancionero';

// Qué parte enseña: cada botón de la barra de la canción abre solo la suya (una hoja corta)
export type SeccionAjustes = 'tono' | 'cejilla' | 'ver' | 'mas';
const TITULOS: Record<SeccionAjustes, string> = { tono: 'Tono', cejilla: 'Cejilla', ver: 'Cómo se ve', mas: 'Más' };

interface Props {
    seccion?: SeccionAjustes;           // sin ella, todo (como antes)
    onEscenario?: () => void;
    abierto: boolean;
    onCerrar: () => void;
    ajustes: AjustesCancion;
    cambiar: (cambio: Partial<AjustesCancion>) => void;
    tonoSuena: string | null;
    posturas: string | null;            // tono de las posturas con cejilla
    recomendada: { cejilla: number; dificiles: number } | null;
    formasRecomendadas: string[];
    dificilesAhora: number;
    onImprimir: () => void;
    onEditar: () => void;
    onBorrar: () => void;
    onVersion?: () => void;
    onVersiones?: () => void;           // las letras de antes (versionesService)
    duracion?: number;                  // segundos de la canción: para bajar la hoja a su ritmo
    cantante?: React.ReactNode;         // dar el tono y el tempo (Cantante.tsx)
    tamano?: React.ReactNode;           // el tamaño de la letra (± que vive en la pantalla)
}

const Fila = ({ titulo, children, nota }: { titulo: string; children: React.ReactNode; nota?: React.ReactNode }) => (
    <div className="py-3">
        <div className="flex items-center justify-between gap-3">
            <p className="text-[15px] font-semibold text-foreground">{titulo}</p>
            {children}
        </div>
        {nota && <div className="mt-1.5 text-[13px] text-muted-foreground">{nota}</div>}
    </div>
);

export function PanelAjustes({ seccion, onEscenario, abierto, onCerrar, ajustes: a, cambiar, tonoSuena, posturas, recomendada, formasRecomendadas, dificilesAhora, onImprimir, onEditar, onBorrar, onVersion, onVersiones, duracion, cantante, tamano }: Props) {
    const sugerir = recomendada && recomendada.cejilla !== a.cejilla && recomendada.dificiles < dificilesAhora;
    const ritmo = segundosAlRitmo(duracion, a);
    const intro = a.intro ?? INTRO;
    const ve = (x: SeccionAjustes) => !seccion || seccion === x;
    // En el ordenador, Escape lo cierra (antes que el atajo de la página para salir del escenario)
    useEffect(() => {
        if (!abierto) return;
        const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); onCerrar(); } };
        window.addEventListener('keydown', f, true);
        return () => window.removeEventListener('keydown', f, true);
    }, [abierto, onCerrar]);
    return createPortal(
        <AnimatePresence>
            {abierto && (
                <motion.div className="fixed inset-0 z-[95] flex items-end md:items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <button aria-label="Cerrar" className="absolute inset-0 bg-black/50" onClick={onCerrar} />
                    <motion.div
                        role="dialog" aria-modal="true" aria-label="Ajustes de la canción"
                        initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ type: 'spring', damping: 30, stiffness: 320 }}
                        className="relative w-full md:max-w-md max-h-[88dvh] overflow-y-auto bg-sheet rounded-t-[22px] md:rounded-[22px] border border-hairline shadow-e3 pb-[calc(1rem+env(safe-area-inset-bottom))]"
                    >
                        <div className="sticky top-0 z-10 bg-sheet px-4 pt-2 pb-2">
                            <div className="mx-auto h-1 w-9 rounded-full bg-fill-strong md:hidden" />
                            <div className="mt-2 flex items-center justify-between">
                                <span className="w-[62px]" />
                                <p className="font-semibold text-[16px] text-foreground">{seccion ? TITULOS[seccion] : 'Ajustes'}</p>
                                <button onClick={onCerrar} className="w-[62px] text-right text-[15px] font-semibold text-foreground active:opacity-60">Listo</button>
                            </div>
                        </div>

                        <div className="px-4 divide-y divide-hairline">
                            {ve('tono') && <Fila titulo="Tono" nota={tonoSuena && <>Suena en <b className="text-foreground">{tonoSuena}</b>{a.semitonos !== 0 && ` (${a.semitonos > 0 ? '+' : ''}${a.semitonos} semitonos)`}</>}>
                                <div className="flex items-center gap-2">
                                    {a.semitonos !== 0 && (
                                        <button onClick={() => cambiar({ semitonos: 0 })} aria-label="Volver al tono original" className="pulsable h-9 w-9 rounded-full bg-fill flex items-center justify-center text-foreground">
                                            <RotateCcw className="h-4 w-4" />
                                        </button>
                                    )}
                                    <Paso etiqueta="Tono" valor={`${a.semitonos > 0 ? '+' : ''}${a.semitonos}`}
                                        onMenos={() => cambiar({ semitonos: a.semitonos <= -11 ? 0 : a.semitonos - 1 })}
                                        onMas={() => cambiar({ semitonos: a.semitonos >= 11 ? 0 : a.semitonos + 1 })} />
                                </div>
                            </Fila>}

                            {ve('cejilla') && <Fila titulo="Cejilla" nota={<>
                                {a.cejilla > 0 && posturas && <p>Con cejilla en el {a.cejilla}, tocas posturas de <b className="text-foreground">{posturas}</b>.</p>}
                                {sugerir && (
                                    <p className="mt-1">
                                        Más fácil {recomendada!.cejilla === 0 ? 'sin cejilla' : `con cejilla en el ${recomendada!.cejilla}`}: {formasRecomendadas.join(', ')}…{' '}
                                        <button onClick={() => cambiar({ cejilla: recomendada!.cejilla })} className="font-semibold text-foreground underline underline-offset-2">Usar</button>
                                    </p>
                                )}
                            </>}>
                                <Paso etiqueta="Cejilla" valor={a.cejilla === 0 ? 'No' : a.cejilla}
                                    onMenos={() => cambiar({ cejilla: a.cejilla - 1 })} menosDesactivado={a.cejilla <= 0}
                                    onMas={() => cambiar({ cejilla: a.cejilla + 1 })} masDesactivado={a.cejilla >= 9} />
                            </Fila>}

                            {ve('ver') && <>
                            {tamano}
                            <div className="py-3 space-y-2">
                                <p className="text-[15px] font-semibold text-foreground">Cifrado</p>
                                <Segmentado etiqueta="Cifrado" valor={a.notacion} onCambio={notacion => cambiar({ notacion })}
                                    opciones={[['original', 'Como está'], ['americana', 'C D E'], ['latina', 'Do Re Mi']] as const} />
                                <Segmentado etiqueta="Alteraciones" valor={a.alteraciones} onCambio={alteraciones => cambiar({ alteraciones })}
                                    opciones={[['auto', 'Automático'], ['sostenidos', 'Sostenidos ♯'], ['bemoles', 'Bemoles ♭']] as const} />
                            </div>

                            <div className="py-3 space-y-2">
                                <p className="text-[15px] font-semibold text-foreground">Mostrar</p>
                                <Segmentado etiqueta="Mostrar" valor={a.vista} onCambio={vista => cambiar({ vista })}
                                    opciones={[['completa', 'Todo'], ['letra', 'Solo letra'], ['acordes', 'Solo acordes']] as const} />
                            </div>

                            <Fila titulo="Que quepa en la pantalla" nota="Elige el tamaño y las columnas para verla entera sin bajar.">
                                <Switch checked={a.ajustar} onCheckedChange={ajustar => cambiar({ ajustar })} aria-label="Que quepa en la pantalla" />
                            </Fila>

                            <div className="py-3 space-y-2">
                                <p className="text-[15px] font-semibold text-foreground">Columnas</p>
                                <Segmentado etiqueta="Columnas" valor={a.columnas} onCambio={columnas => cambiar({ columnas })} desactivado={a.ajustar}
                                    opciones={[[1, 'Una'], [2, 'Dos'], [3, 'Tres']] as const} />
                            </div>
                            <UnaColumnaEnMovil />
                            </>}

                            {ve('mas') && <><div className="py-3">
                                <div className="flex items-center justify-between gap-3">
                                    <p className="text-[15px] font-semibold text-foreground">Velocidad al desplazar</p>
                                    {ritmo === null && (
                                        <Paso etiqueta="Velocidad" valor={Math.round(a.velocidad / 6)}
                                            onMenos={() => cambiar({ velocidad: Math.max(6, a.velocidad - 6) })} menosDesactivado={a.velocidad <= 6}
                                            onMas={() => cambiar({ velocidad: Math.min(90, a.velocidad + 6) })} masDesactivado={a.velocidad >= 90} />
                                    )}
                                </div>
                                {/* Sabiendo lo que dura, la hoja puede bajar entera en ese tiempo */}
                                {!!duracion && (
                                    <div className="mt-2.5 space-y-2.5">
                                        <Segmentado etiqueta="Cómo baja la hoja" valor={ritmo === null ? 'mano' : 'ritmo'} onCambio={v => cambiar({ alRitmo: v === 'ritmo' })}
                                            opciones={[['mano', 'A mano'], ['ritmo', 'Al ritmo de la canción']] as const} />
                                        {ritmo !== null && (
                                            <div className="flex items-center justify-between gap-3">
                                                <p className="text-[13px] text-muted-foreground">
                                                    Dale a <Play className="inline h-3 w-3 align-[-1px]" aria-label="Desplazar" /> al empezar: {intro > 0 ? <>espera la intro ({intro} s) y </> : <>sin intro, </>}baja entera en <b className="text-foreground">{minutos(ritmo)}</b> (dura {minutos(duracion)}).
                                                </p>
                                                <Paso etiqueta="Segundos de intro" valor={<>{intro}<span className="ml-0.5 text-[12px] text-muted-foreground">s intro</span></>}
                                                    onMenos={() => cambiar({ intro: Math.max(0, intro - 5) })} menosDesactivado={intro <= 0}
                                                    onMas={() => cambiar({ intro: Math.min(60, intro + 5) })} masDesactivado={intro >= 60} />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {cantante}
                            </>}
                        </div>

                        {ve('mas') && <div className="mx-4 mt-2 rounded-2xl bg-fill divide-y divide-hairline overflow-hidden">
                            {onEscenario && <Accion icono={Maximize} texto="Modo escenario (pantalla completa)" onClick={onEscenario} />}
                            <Accion icono={Printer} texto="Imprimir o guardar en PDF" onClick={onImprimir} />
                            <Accion icono={Pencil} texto="Editar el texto" onClick={onEditar} />
                            {onVersiones && <Accion icono={History} texto="Versiones anteriores de la letra" onClick={onVersiones} />}
                            {onVersion && <Accion icono={CopyPlus} texto="Hacer mi versión" onClick={onVersion} />}
                            <Accion icono={Trash2} texto="Borrar la canción" onClick={onBorrar} peligro />
                        </div>}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body,
    );
}

function Accion({ icono: Icono, texto, onClick, peligro }: { icono: React.ElementType; texto: string; onClick: () => void; peligro?: boolean }) {
    return (
        <button onClick={onClick} className={`w-full h-12 px-4 flex items-center gap-3 text-[15px] active:bg-fill ${peligro ? 'text-destructive' : 'text-foreground'}`}>
            <Icono className="h-[18px] w-[18px]" /> {texto}
        </button>
    );
}

// En el teléfono: todas las canciones en una columna (también con «que quepa»), para todas
function UnaColumnaEnMovil() {
    const [una, fijar, telefono] = useUnaColumna();
    if (!telefono) return null;
    return (
        <Fila titulo="Siempre una columna en el móvil" nota="Aunque sea larga: se baja con el dedo o el pedal. Vale para todas las canciones.">
            <Switch checked={una} onCheckedChange={fijar} aria-label="Siempre una columna en el móvil" />
        </Fila>
    );
}
