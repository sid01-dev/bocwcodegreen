"""
train_lstm.py  —  CodeGreen BOCW SOS Emergency Classifier (Multi-lingual)
Trains a simple LSTM on a labelled construction-site dataset in multiple languages:
- English
- Hindi (HI)
- Hinglish
- Tamil (TA)
- Tanglish

Labels: 0 = P3 (normal), 1 = P2 (urgent), 2 = P1 (critical)
"""

import json
import os
import pickle

import numpy as np

# ── Multi-lingual Dataset ──────────────────────────────────────────────────
# A mix of English, Hindi, Hinglish, Tamil, & Tanglish sentences
SAMPLES = [
    # ── P1 CRITICAL ────────────────────────────────────────────────────────
    ("worker fell from height unconscious not breathing", 2), # EN
    ("wall collapsed worker buried under rubble not moving", 2), # EN
    ("bijli ka current lag gaya worker behosh ho gaya", 2), # Hinglish
    ("aag lag gayi 3 log fanse hain building blast", 2), # Hinglish
    ("मजदूर ऊंचाई से गिर गया, वह बेहोश है और सांस नहीं ले रहा है", 2), # Hindi
    ("करंट लगने से मजदूर बेहोश हो गया है, खून निकल रहा है", 2), # Hindi
    ("சுவர் இடிஞ்சு விழுந்துடுச்சு இரண்டு தொழிலாளர்கள் மாட்டிக்கிட்டாங்க உயிர்போற நிலைமை", 2), # Tamil (Wall collapsed...)
    ("மின்சாரம் தாக்கி தொழிலாளி மயக்கம் மூச்சு இல்லை", 2), # Tamil (Electrocuted...)
    ("oru thozhilaali machinery la maatikkittar, kai ponal mathiri irukku behosh", 2), # Tanglish
    ("crane vizhunthu 3 periku periya adi, ratham varuthu unconscious", 2), # Tanglish
    ("slab collapsed entire section buried three workers trapped", 2), # EN
    ("welding explosion fifth floor worker critically burned trapped", 2), # EN
    ("scaffold tuta aur 2 workers neeche gir gaye, ek ka sir phata hua hai", 2), # Hinglish

    # ── P2 URGENT ──────────────────────────────────────────────────────────
    ("worker fell from height fracture leg conscious", 1), # EN
    ("chemical spill workers inhaling fumes eye burning", 1), # EN
    ("worker's leg crushed under concrete block, heavy bleeding", 1), # EN
    ("worker ka pair toot gaya hai khoon nikal raha hai jaldi aao", 1), # Hinglish
    ("building me short circuit hua thodi aag hai", 1), # Hinglish
    ("मजदूर का पैर कंक्रीट के नीचे दब गया है, काफी खून बह रहा है", 1), # Hindi
    ("रसायन गिरने से आंखों में जलन हो रही है", 1), # Hindi
    ("கட்டிடத்திலிருந்து விழுந்து கால் முறிவு, பலத்த காயம்", 1), # Tamil
    ("கெமிக்கல் கொட்டி கண்களில் எரிச்சல்", 1), # Tamil
    ("kela ukanthu kaal odinjiduchu romba ratham varuthu", 1), # Tanglish
    ("chemical pattu kannu eriyuthu aachurukku urgent", 1), # Tanglish
    ("heat stroke crane operator collapsed high temperature", 1), # EN

    # ── P3 NORMAL ──────────────────────────────────────────────────────────
    ("minor cut from tool first aid needed", 0), # EN
    ("worker small bruise on leg resting", 0), # EN
    ("chot lagi hai halka khoon hai patti karni hai", 0), # Hinglish
    ("worker thoda thaka hua hai, aaram kar raha hai", 0), # Hinglish
    ("मजदूर को हल्की चोट आई है, पट्टी बंधी है", 0), # Hindi
    ("सर दर्द हो रहा है आराम कर रहे है", 0), # Hindi
    ("சிறிய காயம், முதலுதவி தேவை", 0), # Tamil
    ("லேசான தலைவலி, ஓய்வெடுக்கிறார்", 0), # Tamil
    ("chinna kாயம் (kayam) thaan, first aid pottachu", 0), # Tanglish
    ("poachu oru chinnakkaayam light a thaan valikithu", 0), # Tanglish
    ("worker feels tired needs break no injury", 0), # EN
]

texts  = [s[0] for s in SAMPLES]
labels = [s[1] for s in SAMPLES]

# ── Tokenizer ───────────────────────────────────────────────────────────────
# The tokenizer will naturally build a vocabulary including English words, 
# Hindi script characters, Tamil script characters, and Romanised languages.
from tensorflow.keras.preprocessing.text import Tokenizer          # noqa: E402
from tensorflow.keras.preprocessing.sequence import pad_sequences  # noqa: E402

MAX_WORDS = 5000
MAX_LEN   = 40

tokenizer = Tokenizer(num_words=MAX_WORDS, oov_token="<OOV>")
tokenizer.fit_on_texts(texts)

X = pad_sequences(tokenizer.texts_to_sequences(texts), maxlen=MAX_LEN, padding="pre")
y = np.array(labels)

# ── Model ────────────────────────────────────────────────────────────────────
import tensorflow as tf  # noqa: E402
from tensorflow.keras import layers, models  # noqa: E402

tf.random.set_seed(42)
np.random.seed(42)

model = models.Sequential([
    layers.Embedding(MAX_WORDS, 64, input_length=MAX_LEN),
    layers.LSTM(64, dropout=0.3, recurrent_dropout=0.2),
    layers.Dense(32, activation="relu"),
    layers.Dropout(0.3),
    layers.Dense(3, activation="softmax"),   # P3=0, P2=1, P1=2
], name="multi_lingual_sos_lstm")

model.compile(
    optimizer="adam",
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"],
)
model.summary()

# ── Training ──────────────────────────────────────────────────────────────────
history = model.fit(
    X, y,
    epochs=50,
    batch_size=4,
    validation_split=0.1,
    verbose=1,
)

final_acc = history.history["accuracy"][-1]
print(f"\n✅  Multi-lingual Training complete  —  final accuracy: {final_acc*100:.1f}%")

# ── Save artefacts ────────────────────────────────────────────────────────────
os.makedirs("sos_model", exist_ok=True)

# 1. Keras model (SavedModel format)
model.save("sos_model/lstm_sos.keras")

# 2. Tokenizer word index (JSON — can be loaded in JS too)
tok_json = tokenizer.to_json()
with open("sos_model/tokenizer.json", "w", encoding="utf-8") as f:
    f.write(tok_json)

# 3. Tokenizer pickle (for Python inference)
with open("sos_model/tokenizer.pkl", "wb") as f:
    pickle.dump(tokenizer, f)

# 4. Label map
label_map = {0: "P3", 1: "P2", 2: "P1"}
with open("sos_model/labels.json", "w") as f:
    json.dump(label_map, f)

# 5. Config
with open("sos_model/config.json", "w") as f:
    json.dump({"MAX_WORDS": MAX_WORDS, "MAX_LEN": MAX_LEN}, f)

print("🚀  Artefacts updated in sos_model/. You can now start app.py")
