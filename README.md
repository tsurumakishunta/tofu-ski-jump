# 豆腐スキージャンプ

**[▶ ブラウザで遊ぶ](https://tsurumakishunta.github.io/tofu-ski-jump/)**　·　[プレイ動画（13秒・効果音あり）](https://tsurumakishunta.github.io/tofu-ski-jump/preview.mp4)

[![赤いスキー板に乗って雪山から飛び出した絹ごし豆腐](docs/preview.jpg)](https://tsurumakishunta.github.io/tofu-ski-jump/)

絹ごし豆腐を雪山から飛ばし、八つの角を守って巨大な味噌汁へ着水させる3Dミニゲームです。
PCでもスマホでも、WebGL 2 対応のブラウザで遊べます。

## 遊び方

1. 「スタート」で助走が始まります。白い線が赤いゾーンに入ったら、タップ、クリック、またはスペースキーで踏み切ります。
2. 飛行中は画面の左半分で板の先を下げ、右半分で上げます。左右の矢印キーや A / D キーも使えます。短く押して水平を保ちましょう。
3. お椀の中心で水平に着水すると高得点です。残った角一つにつき100点、中心への近さで最大100点が加わります。満点は900点です。

右上の一時停止ボタンか Esc / P で説明を開きます。R でやり直せます。音と全画面表示も右上で切り替えられます。

## オフラインで遊ぶ

[ゲーム本体をダウンロード](https://github.com/tsurumakishunta/tofu-ski-jump/raw/refs/heads/main/docs/index.html)して、Chrome や Edge などで開いてください。画像、効果音、フォントはすべて HTML に入っています。リポジトリを丸ごとダウンロードした場合は、Windows の「ゲームを起動.cmd」からも起動できます。

自己ベストはブラウザに保存されます。公開版とローカル版の記録は別々です。

## 開発と検証

Node.js 20 以上と npm を使用します。ブラウザテストには Chrome または Edge が必要です。標準位置以外にある場合は環境変数 CHROME に実行ファイルのパスを指定してください。

- `npm ci` で依存関係をインストールします。
- `npm run build` で GitHub Pages 用の `docs/index.html` とローカル用の `index.html` を再生成します。
- `npm test` で飛距離、着水判定、採点を検証します。
- `npm run check:all` でビルドからブラウザの操作、タッチ操作のエミュレーション、記録の引き継ぎ、各画面サイズでの表示、ミュートや再開時の効果音まで検証します。
- `npm run preview` でプレイ動画を再収録します。撮影用の時間制御は配布用 HTML に含まれません。

[効果音](assets/foley) は Sound で生成した雪、風、スキーの留め具、木の器、水しぶきの音を編集し、Web Audio API で再生しています。滑る速さや飛行中の姿勢に合わせて音量と再生速度を調整します。

3D描画には Three.js を使用しています。[雪山の背景](assets/alps.png) は内蔵の画像生成ツールで制作しました。[生成プロンプト](assets/prompts.md) も収録しています。文字には Noto Sans JP と Barlow Condensed を使用しています。配布用 HTML にライブラリとフォントのライセンスを同梱しています。
