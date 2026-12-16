import { Button } from 'primereact/button';
import { InputText } from 'primereact/inputtext';
import { Password } from 'primereact/password';
import { useState, type FormEvent, type ReactNode } from 'react';
import { consultas, ErrorApi, pedir } from '../api';
import { Marco } from '../componentes/Formulario';

type Paso = { tipo: 'clave' } | { tipo: 'codigo'; configurar: { qr: string; secreto: string } | null } | { tipo: 'recuperacion'; codigos: string[] };

const Hoja = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <main className="acceso"><div><img src="/img/logo.svg" width="212" height="72" alt="Grupo Pecuario" /><h1>{titulo}</h1>{children}</div></main>
);

export function Acceso() {
  const [paso, setPaso] = useState<Paso>({ tipo: 'clave' });
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const entrar = () => consultas.invalidateQueries();

  const enviar = (tarea: () => Promise<void>) => async (e: FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    setError('');
    try { await tarea(); } catch (x) { setError(x instanceof ErrorApi ? x.problemas[0]?.mensaje ?? x.message : 'No se pudo entrar.'); } finally { setOcupado(false); }
  };

  if (paso.tipo === 'recuperacion') return (
    <Hoja titulo="Guarda estos códigos">
      <p>Si pierdes el teléfono, cada uno te deja entrar una sola vez. No se vuelven a mostrar.</p>
      <ul className="codigos">{paso.codigos.map((c) => <li key={c}>{c}</li>)}</ul>
      <Button label="Ya los guardé" onClick={entrar} />
    </Hoja>
  );

  if (paso.tipo === 'codigo') return (
    <Hoja titulo={paso.configurar ? 'Protege tu cuenta' : 'Confirma que eres tú'}>
      {paso.configurar ? <>
        <p>Escanea este código con Google Authenticator, Microsoft Authenticator o una aplicación parecida. Luego escribe los 6 números que te muestra.</p>
        <img className="acceso__qr" src={paso.configurar.qr} width="240" height="240" alt="Código QR para la aplicación de autenticación" />
        <p>¿No puedes escanearlo? Escribe esta clave en la aplicación: <code>{paso.configurar.secreto.match(/.{4}/g)?.join(' ')}</code></p>
      </> : <p>Escribe los 6 números de tu aplicación, o uno de tus códigos de recuperación.</p>}
      <form onSubmit={enviar(async () => {
        const { codigos } = await pedir<{ codigos: string[] | null }>('POST', '/acceso/doble-factor', { codigo });
        if (codigos) setPaso({ tipo: 'recuperacion', codigos }); else await entrar();
      })}>
        <Marco id="codigo" etiqueta="Código" error={error}><InputText id="codigo" value={codigo} autoFocus autoComplete="one-time-code" inputMode={paso.configurar ? 'numeric' : 'text'} invalid={!!error} onChange={(e) => setCodigo(e.target.value)} /></Marco>
        <Button type="submit" label="Entrar" loading={ocupado} />
        <Button type="button" text label="Volver" onClick={() => { setPaso({ tipo: 'clave' }); setError(''); setCodigo(''); }} />
      </form>
    </Hoja>
  );

  return (
    <Hoja titulo="Entra al panel">
      <form onSubmit={enviar(async () => {
        const { configurar } = await pedir<{ configurar: { qr: string; secreto: string } | null }>('POST', '/acceso', { correo, clave });
        setClave('');
        setPaso({ tipo: 'codigo', configurar });
      })}>
        <Marco id="correo" etiqueta="Correo"><InputText id="correo" type="email" value={correo} autoComplete="username" autoFocus required onChange={(e) => setCorreo(e.target.value)} /></Marco>
        <Marco id="clave" etiqueta="Clave" error={error}><Password inputId="clave" value={clave} autoComplete="current-password" feedback={false} toggleMask required invalid={!!error} onChange={(e) => setClave(e.target.value)} /></Marco>
        <Button type="submit" label="Continuar" loading={ocupado} />
      </form>
    </Hoja>
  );
}

export function CambiarClave({ obligatorio, alTerminar }: { obligatorio?: boolean; alTerminar?: () => void }) {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [problemas, setProblemas] = useState<{ ruta: string; mensaje: string }[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const error = (r: string) => problemas.find((p) => p.ruta === r)?.mensaje;
  const formulario = (
    <form onSubmit={async (e) => {
      e.preventDefault();
      setOcupado(true);
      try { await pedir('POST', '/cuenta/clave', { actual, nueva }); await consultas.invalidateQueries(); alTerminar?.(); } catch (x) { setProblemas(x instanceof ErrorApi && x.problemas.length ? x.problemas : [{ ruta: 'nueva', mensaje: x instanceof Error ? x.message : 'No se pudo cambiar.' }]); } finally { setOcupado(false); }
    }}>
      <Marco id="actual" etiqueta={obligatorio ? 'Clave temporal' : 'Clave actual'} error={error('actual')}><Password inputId="actual" value={actual} autoComplete="current-password" feedback={false} toggleMask required onChange={(e) => setActual(e.target.value)} /></Marco>
      <Marco id="nueva" etiqueta="Clave nueva" ayuda="Al menos 12 caracteres. Una frase corta es fácil de recordar." error={error('nueva')}><Password inputId="nueva" value={nueva} autoComplete="new-password" feedback={false} toggleMask required onChange={(e) => setNueva(e.target.value)} /></Marco>
      <Button type="submit" label="Cambiar clave" loading={ocupado} />
    </form>
  );
  return obligatorio ? <Hoja titulo="Elige tu clave"><p>La clave con la que entraste es temporal. Crea una que solo tú conozcas.</p>{formulario}</Hoja> : formulario;
}
