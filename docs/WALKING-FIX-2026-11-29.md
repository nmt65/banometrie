# Corecția mersului pe jos din 29 noiembrie

Problema din capturi a fost reprodusă în cinci teste: aleea de acasă urma bordura/iarba, platforma magazinului era prea îngustă pentru mersul drept, iar curba dintre magazin și piață putea bloca deplasarea. Pozițiile valide puteau fi mutate la remontarea orașului.

Traseele au fost măsurate din nou pe pavajul vizibil. Mersul folosește și suprafețele largi din fața clădirilor, cu limite separate pentru curbe și protecție pentru acoperișurile din prim-plan. Recuperarea poziției alege întotdeauna un punct de pavaj valid. Dimensiunea și poziția joystickului nu au fost schimbate în această corecție.

Verificări: 269 teste unitare trecute, inclusiv șapte regresii pentru zonele raportate. Testarea cu evenimente reale de tastatură a parcurs aleea de acasă; tragerea reală a joystickului a parcurs curba magazinului în ambele sensuri. Nu au apărut blocaje sau salturi. Redeschiderea orașului a păstrat exact poziția. Verificări independente pe mai multe scări nu au găsit ieșiri de pe pavaj, depășirea distanței solicitate sau inversarea comenzii.
