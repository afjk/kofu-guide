# 甲府城と小江戸甲府花小路　立体ガイド

甲府城、城下町、甲府駅北側の18地点を、回転・拡大できる地図と音声で案内します。新府城・新宿御苑ガイドの静的配信版を基にしています。

## 建物の表現

絵地図の「天守（推定復元）」は、築城期に天守があったと仮定した三重の創作模型です。天守の実在・外観は未確認です。[県の調査結果](https://www.pref.yamanashi.jp/chiji/kaiken/2803/29.html)と[天守台の発掘図](https://sitereports.nabunken.go.jp/7019)を参照しました。絵地図は現代の地形に重ねるもので、特定の年代の城全体を示すものではありません。

屋根・門・櫓・町家などの形状と配色は dist/buildings.js にまとめています。建物の寸法や外観は縮尺に応じて簡略化しています。樹木と地表・スキャンのデータは独立しています。WebGL 2 では建物をまとめて描画し、カメラ操作中も同じ頂点バッファを使います。建物の検証には node tools/check-buildings.mjs を使います。

## 起動と検証

dist をそのまま HTTPS で配信します。開発用には python3 -m http.server 8000 --directory dist で http://localhost:8000/ にアクセスしてください。位置情報とマイクにはブラウザの許可が必要です。会話処理は端末内で行います。初回はモデルや辞書、実行環境をダウンロードします。範囲外のアクセス地図は Google マップ、任意の言い換え機能だけは Qwen3-0.6B を別途取得します。

- ?view=keep は天守を拡大して表示。?keep=0 は天守を非表示。絵地図のチェックで切り替えられます。
- ?layer=scan&grid=0.5 は建物・樹木込みの高精細表示、?layer=photo は地表に航空写真を重ねた表示。
- ?route=short は石垣、?route=south は鍛冶曲輪門から花小路、?route=reverse はその逆、?route=loop は山手御門から城を経由して花小路へ。
- ?gps=sim で現地ガイドに測位のシミュレーションが追加されます。
- Node.js 24 で node tools/check-map.mjs、node tools/qa.mjs、node tools/check-tts.mjs、node tools/check-speech.mjs yamato、node tools/check-speech.mjs mio を実行できます。音声認識テストは合成音声を使用します。案内カードを変えたら node tools/search-index.mjs で索引を更新してください。

## データの由来

山梨県「[山梨県点群データ（航空LP・MMS）](https://www.geospatial.jp/ckan/dataset/yamanashi-pointcloud-2024)」を [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) で加工。航空レーザ測量による地表 DEM、地物を含む DSM1、オルソ画像を使用。測量時の写真には花小路がまだありません。建物側面は上空からの画像が引き延ばされ、張り出しや橋の下は再現されません。絵地図の地物はイラストで、現況とは一部異なります。

中心は東経138.57105度、北緯35.66535度。横680 m × 縦640 m。平面直角座標第8系からローカル格子に補間。南西から東に、次いで北に向かう Float32 標高を配信。surface1 と scan1 は1 m、surface2 と scan2 は0.5 mで、順に地表と地物表面。水堀などの欠測は推定値です。スキャンは3×3中央値で細かなノイズを低減し、切り出しの縁では地表につなぎます。高低差の案内は地表面を使います。

再生成には NumPy、SciPy、Pillow、pyproj、tifffile が必要です。作業用ディレクトリの kofu-scan/ で python3 /path/to/tools/build-terrain.py を実行し、その親で kofu-geo/map.osm に [抽出範囲](https://www.openstreetmap.org/api/0.6/map?bbox=138.566,35.655,138.580,35.671) の XML を置き、python3 /path/to/tools/build-map.py を実行します。OSM の更新で地物IDが変わる場合には要調整。

道、建物、地物、経路は © OpenStreetMap contributors（ODbL 1.0）。[経路と出典](tools/GEO.md)。現地踏査は未実施。写真は各原作者のライセンスで表示用に縮小。アプリの「使い方」に資料・写真・モデルごとの出典を掲載しています。

## 現地での会話と音声の確認

[通常版](https://afjk.github.io/kofu-guide/)の現地ガイドで「ここは？」と聞くと、直近の測位から見どころを探します。2か所を区別しにくいときは番号と名前を聞き返します。測位中や精度が低いときは現在地を断定しません。会話中の自動案内は発話や回答の合間に一言だけ入り、元の質問候補を残します。

[フィードバック版](https://afjk.github.io/kofu-guide/?feedback=1)では、音が聞こえなかった瞬間に「無音を記録」を押してください。記録だけでは再生やマイクを止めません。必要に応じて「復旧・再生」を押し、「ログ」からJSON保存、コピー、消去ができます。通常版でも「声を選ぶ」から「音声を復旧して再生」が使えます。

診断用の時刻、合成サンプル数と最大振幅、再生時計と出力状態、マイクの処理段階、画面の表示状態、復旧などの操作だけを記録します。時計が進んでいても実際に音が聞こえたかはわかりません。音声、質問や回答、位置や地点番号、URLは記録せず、ログの外部送信も行いません。同じタブの sessionStorage の `kofu.feedback.v1` に直近240イベントと無音の前後を最大4件保持します。「一時記録」と表示される場合は再読み込みの前に保存してください。

### iPhone Safariでの確認手順

1. [GPSシミュレーションと記録](https://afjk.github.io/kofu-guide/?gps=sim&pin=6&feedback=1)で「シミュレーション開始」を押します。「現在地」で拡大し、地図を回転後にもう一度押して向きが保たれることを確かめます。
2. 「方位」を許可し、端末を水平にして縦横を切り替えます。画面上端の方向と青い扇を比較し、全画面と「戻る」、一時停止と再開を試します。拒否時にも現在地と会話が使えることを確認します。
3. 「ここは？」で6番の天守台の案内と質問候補を確認します。改めてシミュレーションを開始し、本丸の会話中に別の未案内地点を指定します。話している間は割り込まず、短い案内の後で元の会話を続けられるか試します。
4. 読み上げ中に「無音を記録」を押し、「復旧・再生」で直前の案内が聞こえるか確かめます。「ログ」から `kofu-audio-<時刻>.json` を保存し、同じタブの再読み込みで記録が残ることと、このガイドのログだけ消せることを確認します。
5. 現地ではフィードバック版の「現在地を使って開始」で実際の測位と方位を確認します。シミュレーションの青い点は動作試験用です。

### 自動テスト

Node.js 24 で次を実行します。GPS、方位センサー、マイクや音声出力の異常は模擬試験です。

```bash
set -e
for check in check-map check-buildings qa check-site-view check-field check-conversation-app check-continuous check-playback check-feedback check-tts
do
  node "tools/$check.mjs"
done
```
