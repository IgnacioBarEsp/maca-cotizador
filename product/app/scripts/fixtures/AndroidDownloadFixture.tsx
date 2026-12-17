import { useState } from 'react';
import { Button, Text, useWindowDimensions, View } from 'react-native';
import { AndroidDownload } from '../../src/ui/AndroidDownload';

export function AndroidDownloadFixture({ Gate: _Gate }: { Gate: unknown }) {
  void _Gate;
  const params = new URLSearchParams(window.location.search);
  const placement = params.get('placement') === 'more' ? 'more' : 'welcome';
  const night = params.get('night') === '1';
  const textScale = Number(params.get('scale') ?? 1) || 1;
  const [visible, setVisible] = useState(true);

  return (
    <View style={{ width: useWindowDimensions().width, paddingHorizontal: 20, backgroundColor: night ? '#16232d' : '#ffffff' }}>
      {visible ? (
        <>
          <AndroidDownload placement={placement} night={night} installed="0.6.2" textScale={textScale} />
          <Button title="Salir" onPress={() => setVisible(false)} />
        </>
      ) : (
        <Text>Fuera</Text>
      )}
    </View>
  );
}
