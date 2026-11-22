import { defineConfig } from 'vite';

// 빌드 대상: 기본 `vite build` = 토스 출시판(release), `vite build --mode web`·개발 서버 = 웹 시험판(web)
// index.html의 '__SB_TARGET__'을 채운다 — 웹 시험판에서만 가짜 결제·가짜 광고·#ch2·#events·테스트 기록이 켜짐
export default defineConfig(({ mode, command }) => {
  const target = command === 'serve' || mode === 'web' ? 'web' : 'release';
  return {
    base: './',
    build: { outDir: mode === 'web' ? 'dist-web' : 'dist', assetsInlineLimit: 0, target: 'es2019' },
    plugins: [{
      name: 'sb-target',
      transformIndexHtml(html) {
        if (!html.includes("'__SB_TARGET__'")) throw new Error('index.html에 __SB_TARGET__ 자리가 없음');
        return html.replace("'__SB_TARGET__'", `'${target}'`);
      },
    }],
  };
});
