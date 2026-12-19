# Мой календарь — ru.calendar.personal

**APK:** PersonalCalendar-1.4.4.apk — VC49 VN1.4.4 platform11/30 SHA256 033e081e8fd3180f5bfdd6700b4b64594f219146638a9ae137c354fedc34def5 keystore calendar-apk2.keystore KSPASS=calendar123

**Сборка:** `KSPASS=calendar123 bash apk-src/build_apk.sh 49 1.4.4 /home/user/calendar-apk2.keystore /home/user/PersonalCalendar-1.4.4.apk`

**Что есть:**
- 22 сферы в `js/muhurta.js` ACTIVITIES (habit/haircut_money/buy_tech/buy_property/spend_self/friends/income_source/sport/meditation/wedding/dentist/cosmetologist/surgery + 7 базовых + Психотерапия(emotions)/Отношения)
- Зелёная подсветка `windows>0`, красная когда 2 из 3 плохих (tBad&&nBad||tBad&&vBad||nBad&&vBad), голубая для заметок. Приоритет: today > green+note gradient > red #ffebee > green #e6f4ea > blue
- Режим `профи/почти/дед` — `<select id="mode-select">` слева в header 78px, `localStorage pc_mode_v1`, пояснения в `js/app-compat.js` sphereExplain (бабушкины) + профи префикс из Muhurta.ACTIVITIES
- Совместимость, периоды, PDF на год (jspdf.umd.min.js), уведомления NB 2 AlarmManager, голос, заметки

**Где править:** сетка `js/app-compat.js` renderGrid, пояснения там же, сферы `js/muhurta.js` + `js/app-compat.js` SPHERE_GROUPS/sphereNames.
