// シーン別の会話集（旅行編・バイト編）。モック用・未監修。
// 旅行編: 自分が旅行者として話す。バイト編: 日本の店や宿で、海外からのお客さんを迎える側として話す。
// who: 'me' は自分が言う文、'them' は相手から聞く文（聞き取れるように練習する）。
// 行の形: [id, who, 日本語, 英語, 韓国語, 中国語（簡体字）]

export const SCENE_LANGS = ['en', 'ko', 'zh'];

const P = (rows) => rows.map(([id, who, ja, en, ko, zh]) => ({ id, who, ja, en, ko, zh }));

export const SCENE_PACKS = [
  {
    id: 'travel', title: '旅行編', role: 'あなたは旅行者', icon: '🧳',
    scenes: [
      { id: 'transport', title: '空港・電車・タクシー', lang: 'en', tip: '行き先は地名だけでも通じます。地図アプリの画面を見せながら言うと確実。',
        phrases: P([
          ['bus-airport', 'me', 'このバスは空港に行きますか？', 'Does this bus go to the airport?', '이 버스 공항에 가요?', '这辆公交车去机场吗？'],
          ['buy-ticket', 'me', '切符はどこで買えますか？', 'Where can I buy a ticket?', '표는 어디서 살 수 있어요?', '在哪里买票？'],
          ['one-ticket', 'me', '大阪まで1枚お願いします。', 'One ticket to Osaka, please.', '오사카까지 한 장 주세요.', '一张去大阪的票。'],
          ['platform', 'them', '3番線から出ます。', 'It leaves from platform 3.', '3번 승강장에서 출발해요.', '在三号站台上车。'],
          ['change-trains', 'me', '乗り換えは必要ですか？', 'Do I need to change trains?', '갈아타야 해요?', '需要换车吗？'],
          ['get-off', 'me', 'ここで降ります。', "I'll get off here.", '여기서 내릴게요.', '我在这儿下车。'],
          ['taxi-address', 'me', 'この住所までお願いします。', 'To this address, please.', '이 주소로 가 주세요.', '请到这个地址。'],
        ]) },
      { id: 'hotel-guest', title: 'ホテルに泊まる', lang: 'en', tip: '予約の名前はゆっくり、つづりも言えるように。',
        phrases: P([
          ['check-in', 'me', 'チェックインをお願いします。', "I'd like to check in, please.", '체크인하려고요.', '我要办入住。'],
          ['have-reservation', 'me', '予約しています。名前はケンです。', 'I have a reservation. My name is Ken.', '예약했어요. 이름은 켄이에요.', '我预订了，我叫健。'],
          ['see-passport', 'them', 'パスポートを見せていただけますか？', 'May I see your passport?', '여권 좀 보여 주시겠어요?', '可以看一下您的护照吗？'],
          ['breakfast-time', 'me', '朝食は何時からですか？', 'What time is breakfast?', '아침 식사는 몇 시부터예요?', '早餐几点开始？'],
          ['wifi', 'me', 'Wi-Fiのパスワードは何ですか？', "What's the Wi-Fi password?", '와이파이 비밀번호가 뭐예요?', 'Wi-Fi密码是多少？'],
          ['keep-bags', 'me', '荷物を預かってもらえますか？', 'Can you keep my bags?', '짐 좀 맡아 주실 수 있어요?', '可以帮我寄存行李吗？'],
          ['ac-broken', 'me', 'エアコンが動きません。', "The air conditioner doesn't work.", '에어컨이 안 돼요.', '空调坏了。'],
          ['check-out', 'me', 'チェックアウトをお願いします。', "I'd like to check out, please.", '체크아웃할게요.', '我要退房。'],
        ]) },
      { id: 'eat-out', title: 'レストランで食べる', lang: 'en', tip: '指さし＋「これ」で注文できます。アレルギーは最初に伝えましょう。',
        phrases: P([
          ['table-two', 'me', '2人です。', 'A table for two, please.', '두 명이요.', '两位。'],
          ['menu', 'me', 'メニューをください。', 'Can I see the menu?', '메뉴판 좀 주세요.', '请给我菜单。'],
          ['spicy', 'me', 'これは辛いですか？', 'Is this spicy?', '이거 매워요?', '这个辣吗？'],
          ['two-of-these', 'me', 'これを2つください。', 'Two of these, please.', '이거 두 개 주세요.', '这个要两个。'],
          ['allergy', 'me', '卵のアレルギーがあります。', "I'm allergic to eggs.", '계란 알레르기가 있어요.', '我对鸡蛋过敏。'],
          ['water', 'me', 'お水をください。', 'Can I have some water?', '물 좀 주세요.', '请给我一杯水。'],
          ['pay-card', 'me', 'カードで払えますか？', 'Can I pay by card?', '카드 돼요?', '可以刷卡吗？'],
          ['pay-separately', 'me', '別々に払います。', "We'll pay separately.", '따로 계산할게요.', '我们分开付。'],
        ]) },
      { id: 'shop-sightseeing', title: '買い物・観光', lang: 'en', tip: '「見ているだけ」が言えると、お店に気軽に入れます。',
        phrases: P([
          ['just-looking', 'me', '見ているだけです。', "I'm just looking.", '그냥 구경하는 거예요.', '我只是看看。'],
          ['other-color', 'me', 'これの別の色はありますか？', 'Do you have this in another color?', '이거 다른 색 있어요?', '这个有别的颜色吗？'],
          ['discount', 'me', '少し安くなりますか？', 'Can you give me a discount?', '좀 깎아 주실 수 있어요?', '能便宜一点吗？'],
          ['tax-free', 'me', '免税できますか？', 'Can I shop tax-free?', '면세 돼요?', '可以免税吗？'],
          ['entrance-fee', 'me', '入場料はいくらですか？', 'How much is the entrance fee?', '입장료가 얼마예요?', '门票多少钱？'],
          ['photo-ok', 'me', 'ここで写真を撮ってもいいですか？', 'Can I take pictures here?', '여기서 사진 찍어도 돼요?', '这里可以拍照吗？'],
          ['lost-way', 'me', '道に迷いました。', "I'm lost.", '길을 잃었어요.', '我迷路了。'],
          ['nearest-store', 'me', '一番近いコンビニはどこですか？', "Where's the nearest convenience store?", '제일 가까운 편의점이 어디예요?', '最近的便利店在哪里？'],
        ]) },
      { id: 'trouble', title: '困ったとき', lang: 'en', tip: '短く、大きな声で。まわりの人に助けを求めてOK。',
        phrases: P([
          ['help', 'me', '助けてください！', 'Help!', '도와주세요!', '救命！'],
          ['lost-wallet', 'me', '財布をなくしました。', 'I lost my wallet.', '지갑을 잃어버렸어요.', '我的钱包丢了。'],
          ['feel-sick', 'me', '気分が悪いです。', "I don't feel well.", '몸이 안 좋아요.', '我不舒服。'],
          ['see-doctor', 'me', '病院に行きたいです。', 'I need to see a doctor.', '병원에 가고 싶어요.', '我想去医院。'],
          ['call-police', 'me', '警察を呼んでください。', 'Please call the police.', '경찰 좀 불러 주세요.', '请帮我叫警察。'],
          ['japanese-speaker', 'me', '日本語を話せる人はいますか？', 'Is there anyone who speaks Japanese?', '일본어 할 수 있는 분 있어요?', '有会说日语的人吗？'],
        ]) },
    ],
  },
  {
    id: 'job', title: 'バイト編', role: 'あなたは日本で働くスタッフ', icon: '🧑‍🍳',
    scenes: [
      { id: 'yakiniku', title: '焼肉屋', lang: 'ko', tip: '韓国の焼肉店では、肉をはさみで切り、葉物野菜で包んで食べるのが一般的。はさみやサンチュをよく聞かれます。',
        phrases: P([
          ['welcome-how-many', 'me', 'いらっしゃいませ！何名様ですか？', 'Hello! How many people?', '어서 오세요! 몇 분이세요?', '欢迎光临！几位？'],
          ['three-people', 'them', '3人です。', 'Three, please.', '세 명이요.', '三个人。'],
          ['this-way', 'me', 'こちらの席へどうぞ。', 'Right this way, please.', '이쪽으로 오세요.', '这边请。'],
          ['order-tablet', 'me', 'ご注文はタブレットでお願いします。', 'Please order on the tablet.', '주문은 태블릿으로 해 주세요.', '请用平板点餐。'],
          ['all-you-can-eat', 'me', '食べ放題は90分です。', "It's all-you-can-eat for 90 minutes.", '무한리필은 90분이에요.', '自助餐限时九十分钟。'],
          ['last-order', 'me', 'ラストオーダーは終了の15分前です。', 'Last orders are 15 minutes before the end.', '마지막 주문은 끝나기 15분 전이에요.', '最后点单是结束前十五分钟。'],
          ['change-grill', 'me', '網を交換しましょうか？', 'Shall I change the grill for you?', '불판 갈아 드릴까요?', '要给您换烤网吗？'],
          ['scissors', 'them', 'はさみをください。', 'Can I have some scissors?', '가위 좀 주세요.', '请给我剪刀。'],
          ['lettuce', 'them', 'サンチュはありますか？', 'Do you have lettuce for wrapping?', '상추 있어요?', '有生菜吗？'],
          ['cook-well', 'me', 'お肉はよく焼いてお召し上がりください。', 'Please cook the meat well before eating.', '고기는 잘 익혀서 드세요.', '肉请烤熟后再吃。'],
          ['careful-hot', 'me', '熱いので気をつけてください。', "Careful, it's hot.", '뜨거우니까 조심하세요.', '小心烫。'],
          ['pay-register', 'me', 'お会計はレジでお願いします。', 'Please pay at the register.', '계산은 카운터에서 해 주세요.', '请到收银台结账。'],
        ]) },
      { id: 'hotel-front', title: 'ホテルのフロント', lang: 'en', tip: '数字（部屋番号・時間）はゆっくり、指で示しながら言うと伝わります。',
        phrases: P([
          ['welcome-checkin', 'me', 'いらっしゃいませ。チェックインですか？', 'Welcome. Are you checking in?', '어서 오세요. 체크인하시겠어요?', '欢迎光临。您要办理入住吗？'],
          ['your-name', 'me', 'お名前をいただけますか？', 'May I have your name, please?', '성함이 어떻게 되세요?', '请问您贵姓？'],
          ['passport-please', 'me', 'パスポートをお願いします。', 'Your passport, please.', '여권 부탁드립니다.', '请出示您的护照。'],
          ['room-number', 'me', 'お部屋は805号室です。', 'Your room is 805.', '방은 805호입니다.', '您的房间是805号。'],
          ['breakfast-info', 'me', '朝食は2階で、7時から10時までです。', 'Breakfast is on the second floor, from 7 to 10.', '조식은 2층에서 7시부터 10시까지예요.', '早餐在二楼，七点到十点。'],
          ['checkout-time', 'me', 'チェックアウトは11時です。', 'Check-out is at 11.', '체크아웃은 11시입니다.', '退房时间是十一点。'],
          ['guest-keep-bags', 'them', '荷物を預かってもらえますか？', 'Can you keep our bags?', '짐 좀 맡길 수 있을까요?', '可以寄存行李吗？'],
          ['claim-tag', 'me', 'はい、お預かりします。こちらが番号札です。', "Sure. Here's your claim tag.", '네, 맡아 드릴게요. 여기 번호표예요.', '好的，这是您的号码牌。'],
          ['call-taxi', 'me', 'タクシーをお呼びしましょうか？', 'Shall I call a taxi for you?', '택시 불러 드릴까요?', '需要帮您叫出租车吗？'],
        ]) },
      { id: 'ryokan', title: '旅館', lang: 'en', tip: 'お風呂や浴衣など、初めての人が多い習慣は「〜してください」と短く、身ぶりもつけて。',
        phrases: P([
          ['shoes-off', 'me', 'こちらで靴を脱いでください。', 'Please take off your shoes here.', '여기서 신발을 벗어 주세요.', '请在这里脱鞋。'],
          ['dinner-room', 'me', '夕食は6時にお部屋にお持ちします。', "We'll bring dinner to your room at 6.", '저녁 식사는 6시에 방으로 가져다 드릴게요.', '晚餐六点送到您的房间。'],
          ['yukata', 'me', '浴衣は左を上にして着ます。', 'Wear the yukata with the left side over the right.', '유카타는 왼쪽이 위로 가게 입어요.', '浴衣要左边在上面。'],
          ['bath-hours', 'me', '大浴場は夜11時までです。', 'The large bath is open until 11 p.m.', '대욕장은 밤 11시까지예요.', '大浴场开到晚上十一点。'],
          ['wash-first', 'me', 'お湯に入る前に体を洗ってください。', 'Please wash your body before getting in the bath.', '탕에 들어가기 전에 몸을 씻어 주세요.', '进浴池前请先洗身体。'],
          ['no-towel', 'me', 'タオルはお湯に入れないでください。', "Please don't put your towel in the water.", '수건은 탕에 넣지 마세요.', '请不要把毛巾放进水里。'],
          ['futon', 'me', 'お布団は夜にお敷きします。', "We'll lay out your futon in the evening.", '이불은 저녁에 깔아 드릴게요.', '晚上我们会为您铺被褥。'],
          ['tattoo', 'them', 'タトゥーがあっても入れますか？', 'Can I use the bath with a tattoo?', '문신이 있어도 들어갈 수 있어요?', '有纹身可以泡澡吗？'],
          ['private-bath', 'me', '貸切風呂ならご利用いただけます。', 'You can use the private bath.', '가족탕은 이용하실 수 있어요.', '您可以使用私人浴池。'],
        ]) },
      { id: 'restaurant-staff', title: '飲食店・カフェ', lang: 'en', tip: '食べられない物（豚肉・お酒・卵など）を聞かれたら、わからないときは確認してから答えましょう。',
        phrases: P([
          ['here-or-togo', 'me', '店内でお召し上がりですか、お持ち帰りですか？', 'For here or to go?', '드시고 가세요, 포장하세요?', '在这儿吃还是带走？'],
          ['ready-order', 'me', 'ご注文はお決まりですか？', 'Are you ready to order?', '주문하시겠어요?', '您要点餐了吗？'],
          ['has-pork', 'them', 'これは豚肉が入っていますか？', 'Does this have pork in it?', '이거 돼지고기 들어가요?', '这个有猪肉吗？'],
          ['pork-answer', 'me', 'はい、入っています。こちらは入っていません。', "Yes, it does. This one doesn't.", '네, 들어가요. 이건 안 들어가요.', '有的。这个没有。'],
          ['vegetarian', 'them', 'ベジタリアン向けはありますか？', 'Do you have anything vegetarian?', '채식 메뉴 있어요?', '有素食吗？'],
          ['wait-moment', 'me', '少々お待ちください。', 'Just a moment, please.', '잠시만 기다려 주세요.', '请稍等。'],
          ['sorry-wait', 'me', 'お待たせしました。', 'Sorry to keep you waiting.', '오래 기다리셨습니다.', '让您久等了。'],
          ['chopsticks-fork', 'me', 'お箸とフォーク、どちらがいいですか？', 'Would you like chopsticks or a fork?', '젓가락하고 포크 중에 뭐가 좋으세요?', '您要筷子还是叉子？'],
          ['cash-only', 'me', '現金のみです。', 'Cash only, sorry.', '현금만 돼요.', '只收现金。'],
          ['come-again', 'me', 'ありがとうございました。またお越しください！', 'Thank you! Please come again!', '감사합니다. 또 오세요!', '谢谢光临，欢迎再来！'],
        ]) },
    ],
  },
];

export const PACK_BY_ID = Object.fromEntries(SCENE_PACKS.map((p) => [p.id, p]));

/** 場面を探す。見つからなければ null（URLから来る値なので必ず確かめる） */
export function findScene(packId, sceneId) {
  const pack = Object.hasOwn(PACK_BY_ID, packId) ? PACK_BY_ID[packId] : null;
  const scene = pack && pack.scenes.find((s) => s.id === sceneId);
  return scene ? { pack, scene } : null;
}

/** 場面で使う言語。利用者が選んだ言語があればそれ、なければ場面の既定（焼肉屋は韓国語） */
export function sceneLang(scene, preferred) {
  return SCENE_LANGS.includes(preferred) ? preferred : scene.lang;
}

/** 全フレーズ数 */
export const sceneCount = () => SCENE_PACKS.reduce((n, p) => n + p.scenes.reduce((m, s) => m + s.phrases.length, 0), 0);
