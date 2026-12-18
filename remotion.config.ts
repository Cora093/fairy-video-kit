import path from 'node:path';
import { Config } from '@remotion/cli/config';

const ROOT = process.cwd();

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer('angle');
Config.overrideWebpackConfig((current) => ({
  ...current,
  resolve: {
    ...current.resolve,
    alias: {
      ...(current.resolve?.alias ?? {}),
      '@kit': path.resolve(ROOT, 'src/kit'),
    },
    modules: [
      path.resolve(ROOT, 'node_modules'),
      ...(current.resolve?.modules ?? ['node_modules']),
    ],
  },
}));
