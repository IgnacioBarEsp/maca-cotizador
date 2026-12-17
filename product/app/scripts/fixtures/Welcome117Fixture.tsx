import {Welcome117} from '../../src/ui/Welcome117';
export function Welcome117Fixture({Gate:_Gate}:{Gate:unknown}) {
  void _Gate;
  const params = new URLSearchParams(window.location.search);
  const night = params.get('night') === '1';
  const allowGuest = params.get('restricted') !== '1';
  const media = params.get('media') === '1';
  const replay = params.get('replay') === '1';
  const scaleParam = Number(params.get('scale') ?? '1');
  const textScale = Number.isFinite(scaleParam) ? scaleParam : 1;
  const photo = media ? {uri:'/photo.webp'} : undefined;
  const flower = media ? {uri:'/flower.svg'} : undefined;
  document.body.dataset.actions = '';
  const record = (action: string) => {
    const current = document.body.dataset.actions ?? '';
    document.body.dataset.actions = current ? `${current},${action}` : action;
  };
  return <Welcome117
    night={night}
    installed="0.6.2"
    allowGuest={allowGuest}
    accountNote={allowGuest ? 'Sin cuenta, tus datos se guardan aparte en este navegador. Las cuentas solo funcionan en este navegador.' : 'El taller requiere iniciar sesión. Las cuentas solo funcionan en este navegador.'}
    photo={photo}
    flower={flower}
    textScale={textScale}
    onLogin={() => record('login')}
    onCreate={() => record('create')}
    onGuest={() => record('guest')}
    onBack={replay ? () => record('back') : undefined}
  />;
}
