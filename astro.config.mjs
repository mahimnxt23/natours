import { defineConfig, fontProviders } from 'astro/config';

export default defineConfig({
	devToolbar: { enabled: false },
	fonts: [
		{
			provider: fontProviders.fontsource(),
			name: 'National Park',
			cssVariable: '--font-park',
			weights: ['200 800'],
			styles: ['normal'],
			subsets: ['latin'],
			fallbacks: ['Trebuchet MS', 'sans-serif'],
		},
	],
});
