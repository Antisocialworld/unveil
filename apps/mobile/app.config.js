const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
      resolveJsonModule: true,
    },
    fileName: filename,
  }).outputText;
  module._compile(output, filename);
};

const appJson = require('./app.json');
const appName = require('../../packages/shared/src/name.json');
const tokens = require('../../packages/shared/design-system/tokens/design-variables.json');
const { COPY } = require('../../packages/shared/src/copy.ts');

const primary = tokens.variables['--md-sys-color-primary'];

module.exports = {
  expo: {
    ...appJson.expo,
    name: appName.name,
    scheme: 'unveil',
    plugins: [
      ...(appJson.expo.plugins ?? []),
      ['expo-camera', {
        cameraPermission: COPY.cameraPermission,
        microphonePermission: false,
        recordAudioAndroid: false,
      }],
    ],
    icon: './assets/icons/icon.png',
    splash: {
      ...appJson.expo.splash,
      image: './assets/icons/splash.png',
      backgroundColor: primary,
    },
    android: {
      ...appJson.expo.android,
      adaptiveIcon: {
        ...appJson.expo.android?.adaptiveIcon,
        foregroundImage: './assets/icons/adaptive-icon.png',
        monochromeImage: './assets/icons/monochrome-icon.png',
        backgroundColor: primary,
      },
    },
  },
};
