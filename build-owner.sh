#!/bin/sh
# owner.html = نسخة من index.html بتفتح دايماً كشاشة بيع المدير، بأيقونة وتطبيق منفصلين عن تطبيق رغد.
# بعد أي تعديل على index.html شغّل: sh build-owner.sh  (أو انسخ index.html لـ owner.html وغيّر السطرين يدوياً)
sed -e 's#<link rel="manifest" href="manifest-sale.webmanifest">#<link rel="manifest" href="manifest-owner.webmanifest">\n<script>window.FORCE_OWNER = true;</script>#' \
    -e 's#<meta name="theme-color" content="\#382342">#<meta name="theme-color" content="\#173841">#' \
    -e 's#<title>كرم ستور — البيع</title>#<title>كرم ستور — بيع المدير</title>#' index.html > owner.html
