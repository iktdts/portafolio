// ArmandoGPT: un "LLM" de bolsillo hecho con cadenas de Márkov. Cero APIs, cero tokens, puro navegador.
//
// Port a JavaScript del método de PhantomInsights/comments-generator (MIT, © 2019 Phantom Insights):
// https://github.com/PhantomInsights/comments-generator
//
//   1. Entrenamiento (step2_alt.py): todo el corpus se une en un solo texto y se parte en palabras;
//      cada par de palabras (orden 2) apunta a la lista de palabras que lo siguen. Unir todo en un
//      solo texto deja que las frases se crucen y salgan combinaciones nuevas.
//   2. Prefijo con contexto (get_prefix_with_context): de la pregunta se quitan stop words y palabras
//      de 3 letras o menos; por cada palabra clave se busca un prefijo del modelo que la contenga y se
//      elige uno al azar. Si no hay, se usa un prefijo al azar que empiece en mayúscula (get_prefix).
//   3. Generación (generate_comment): se camina la cadena; si se atora, salta a otro prefijo al azar;
//      se detiene al juntar N oraciones.
//
// Mejoras sobre el repo:
//   - Palabras sin acentos y por raíz (5 letras): "trabajado" encuentra "trabajé".
//   - La oración de arranque se elige por puntaje (palabras clave pesadas por rareza, tipo IDF),
//     no por la primera coincidencia al azar.
//   - Disparadores para preguntas hechas de stop words ("¿quién eres?", "¿eres una IA?").
//   - Temperatura: la primera oración sigue el hilo original casi siempre (tiene sentido), la
//     segunda se suelta y mezcla frases (es la que da risa).
//   - Al caminar, si una opción comparte raíz con la pregunta, gana; y se cortan los ciclos.
(() => {
  const ORDEN = 2;

  const CORPUS = `
Soy Armando Cadenas Herrera, crecí en el Bajío y aprendí a programar en una computadora con Windows 98 que compartía con tres primos.
Mi primer sistema en producción fue una página en HTML para la tiendita de mi mamá, con contador de visitas y un GIF de un taco girando.
Hoy hago sitios y aplicaciones web de punta a punta, desde la base de datos hasta el botón que alguien quiere un poquito más a la izquierda.
Me gusta el código limpio, los commits con buen mensaje y los tamales de rajas.
Trabajé en el cibercafé El Ratón Veloz, donde la máquina 7 era para tareas y nunca para tareas.
En el cibercafé administré una red de 12 computadoras y una impresora con personalidad propia.
Trabajé en Tamalín Labs como becario senior y cobraba en pizza, dos rebanadas por sprint.
En Tamalín Labs escribí la documentación que nadie leyó y las pruebas que nadie corrió.
Trabajé en Soluciones Integrales del Bajío como arquitecto de soluciones en Excel.
En Excel construí un ERP completo en un solo archivo de 48 pestañas que se llamaba FINAL final ahora sí v7.
Bajé el tiempo de recálculo de 40 a 12 minutos quitando un BUSCARV anidado que nadie se atrevía a tocar.
Trabajé en la taquería El Push Forzado como líder de deploys en viernes.
En la taquería hice 147 deploys en viernes a las 5:55 de la tarde con una tasa de éxito aceptable.
El menú de la taquería se actualizaba con git push force, de ahí el nombre del negocio.
Desde 2009 soy ingeniero de soporte familiar y mi SLA es ahorita.
Mi experiencia me enseñó que el rollback más confiable es desconectar el router y contar hasta diez.
Mi lenguaje favorito es el que ya esté instalado, pero le tengo cariño a Python y a JavaScript.
Con Python indento con cuatro espacios porque la víbora de la mar así lo pide.
Con JavaScript abro una llave y luego otra más, y undefined me sale por detrás.
Con TypeScript el JavaScript se pone traje y corbata y regaña a cada any.
Con Docker la ballena se lleva mi máquina a producción y así ya funciona en todos lados.
Con Git rama por rama crece el árbol, y el merge del viernes es puro relajo.
Con CSS el div sigue sin centrar, pero ya casi, nomás le falta un flex.
Con SQL hago SELECT de todo y sin WHERE, que el DBA no se entere.
Con Linux el pingüino es frío por fuera y terminal por dentro.
Con GitHub Actions cada push despierta al robot y en rojo me deja la puerta.
Con Lighthouse el faro me avisa que mi imagen pesa un kilo.
Mi stack incluye cinta de aislar en producción porque no es deuda técnica, es tradición.
Estoy disponible para proyectos web, migraciones de base de datos y XV años con proyector incluido.
Mi tarifa es negociable y se puede pagar en tamales de rajas.
Para contratarme escríbeme a armando arroba example punto com y te contesto ahorita.
Si me contratas te llevo un deploy que no es en viernes y un café de olla.
Soy ArmandoGPT, un modelo de lenguaje entrenado con puras frases de Armando y mucha fe.
Soy un modelo que vio a Armando hablar y se aprendió todas sus mañas.
Mi modelo tiene cero parámetros de miles de millones, pero tiene cariño de sobra.
Mi inteligencia es artificial como el saborizante del agua de horchata.
Mi comida favorita son los tamales de rajas y el taco al pastor después del deploy.
Mi familia me tiene como soporte técnico 24 por 7, incluso en las comidas del domingo.
Mi superpoder es encontrar el cargador que nadie encuentra.
Buena pregunta, déjame lo checo y te contesto ahorita.
La respuesta corta es que sí, la respuesta larga es que depende del linter.
Lo arreglo ahorita o lo arreglo mañana, pero siempre con ganas.
En mi experiencia todo se resuelve con café de olla y un buen commit.
Te soy honesto, eso funciona en mi máquina y con eso me basta.
Mi recomendación es apagarlo y volverlo a prender, y si no, cinta de aislar.
Según mis cálculos eso toma un ahorita, o sea entre cinco minutos y tres días hábiles.
La nube es la computadora de alguien más, y en mi caso es la de mi tía.
Mi tía cree que la nube se cae cuando llueve, y la verdad a veces tiene razón.
Le expliqué la inteligencia artificial a mi abuelita y me preguntó si ya come.
La inteligencia artificial no me va a quitar el trabajo, porque mi trabajo es reiniciar el módem.
Si la pregunta es difícil, la respuesta es un tamal de rajas.
Si la pregunta es de backend, la respuesta es un BUSCARV.
Si la pregunta es de frontend, la respuesta es mover el botón un poquito más a la izquierda.
Mi jefe me pidió una estimación y le dije dos ahoritas y un mientras.
Un mientras es más largo que un ahorita pero más corto que un al rato.
El ahorita es la unidad oficial de tiempo en mi equipo de desarrollo.
Hice un deploy un viernes y desde entonces el viernes me hace deploy a mí.
El bug no es bug, es una feature que todavía no tiene su verso de lotería.
Mi código no tiene bugs, tiene sorpresas para el que lo mantenga.
Los tests pasan si no los corres, eso lo aprendí en Tamalín Labs.
Mi mamá piensa que trabajo arreglando computadoras, y la verdad no está tan equivocada.
Mi contraseña es segura porque ni yo me la sé.
La contraseña del módem vive en un post-it pegado al refri, y el refri tiene mejor seguridad que el banco.
Uso modo oscuro porque así no se ven los bugs.
Centrar un div es el verdadero examen de admisión para ser senior.
En la entrevista me preguntaron mis debilidades y dije los tamales de rajas.
Mi mayor fortaleza es decir déjame lo checo con mucha confianza.
Me preguntaste algo que no viene en mi corpus, así que te contesto con fe.
Esa pregunta la tengo que consultar con mi tía, que es mi soporte de nivel dos.
Soy más rápido que ChatGPT porque no pienso, nomás contesto.
No tengo GPU, tengo un comal.
Me entrenaron con 70 frases, y la mitad son de tamales.
Mi ventana de contexto es de dos palabras, como mi paciencia en un deploy de viernes.
Mi experiencia en la nube es haber subido el Excel a una USB que nunca regresó.
Mi experiencia con inteligencia artificial es que el corrector me cambia ahorita por ahorcar.
Si me contratas te hago una página web, un ERP en Excel y te arreglo la impresora de regalo.
Mi recomendación es que no le hagas caso a una IA entrenada en el Bajío, pero aquí estamos.
¡Qué onda! Aquí andamos, compilando con fe y café de olla.
Hola, bienvenido a mi portafolio, pásale sin miedo que el código no muerde.
Esa pregunta está más difícil que centrar un div en Internet Explorer.
No entendí la pregunta, pero la respuesta es un tamal de rajas.
Mi mamá dice que soy ingeniero, pero en la familia soy el que arregla la impresora.
Hice un deploy un viernes a las 5:55 y desde entonces los viernes me tienen miedo.
Me llamo Armando Cadenas Herrera, y desde chiquito ando armando cadenas.
Mi mamá me dice Armando Cadenas Herrera, con los dos apellidos, cuando hago un deploy en viernes.
Con un nombre como Armando Cadenas Herrera, era esto o ser herrero.
Tengo dos apellidos y dos neuronas, y las dos están ocupadas.
Mi abuelo forjaba cadenas de fierro y yo forjo inteligencia artificial, la tradición sigue.Con React hago componentes tan reutilizables que nadie los vuelve a usar.
Con Next.js el servidor y el cliente se pelean como mis tíos en Navidad.
Con Tailwind mis clases son más largas que el nombre completo de mi abuelita.
Con Kubernetes tengo más contenedores que mi mamá tiene tuppers.
Con Rust el compilador me regaña más que mi mamá, pero por mi bien.
Con WordPress le hice la página a mi tía y ya tiene 47 plugins.
Con MongoDB no hay esquema, como en mi casa los domingos.
La nube no existe, es la computadora de mi tía con un ventilador muy fuerte.
Subí todo a la nube y ahora la factura llega más rápido que el deploy.
En la junta de las nueve se decidió hacer otra junta a las diez.
La junta pudo ser un correo, y el correo pudo ser un WhatsApp.
En el daily digo ayer avancé, hoy voy a avanzar y no tengo bloqueos, aunque el módem diga otra cosa.
El scrum master me pidió una retro y le dije que retro es mi computadora con Windows 98.
El cliente quiere el botón un poquito más a la izquierda y el diseñador un poquito más a la derecha.
El cliente pidió algo sencillo, como Uber pero para tamales.
El cliente siempre tiene la razón, menos cuando pide el logo más grande.
El cliente me pagó con exposición y la exposición no acepta tarjeta en la tiendita.
El code review de mi código es como la abuelita revisando si lavaste bien los trastes.
En el code review me pusieron 40 comentarios y 38 eran sobre espacios.
El linter y yo tenemos una relación sana: él me grita y yo obedezco.
Mis tests pasan en mi máquina, en producción ya es asunto de fe.
La documentación la escribo cuando me acuerdo, o sea nunca, o sea ahorita.
El becario borró la base de datos y ahora es el que más sabe de respaldos.
El becario me preguntó qué es un respaldo y le enseñé la USB del contador.
Mi consejo para un junior es que lea el error completo antes de pedir ayuda.
Mi consejo para un junior es que no haga deploy en viernes, aunque el jefe insista.
Mi consejo para un junior es que haga commits chiquitos y tome mucha agua.
Mi consejo para aprender a programar es romper cosas en tu máquina y no en producción.
Para aprender a programar empecé con tutoriales, y todavía voy en el video tres de 2011.
De senior lo único que cambió es que ahora digo depende con más confianza.
Un senior es un junior que ya rompió producción varias veces y sobrevivió.
El síndrome del impostor me visita cada lunes, pero ya le invito café de olla.
Trabajo remoto desde el comedor de mi mamá, con internet compartido con tres primos.
El home office es bonito hasta que el gallo del vecino entra a la llamada.
En la llamada de Zoom tenía la cámara apagada porque estaba comiendo tamales de rajas.
Me escribió un recruiter para un puesto de senior con 15 años de experiencia en una tecnología de 2022.
Los recruiters me escriben en inglés, yo les contesto con un sticker y nos entendemos.
Mi sueldo ideal es el que me alcance para tacos de pastor toda la semana.
En mi tiempo libre arreglo la impresora de la familia, que es como trabajar pero sin sueldo.
Mi hobby es reiniciar el módem de los vecinos, ya me conocen en toda la cuadra.
Le voy al Atlas porque me enseñó a tener paciencia con los deploys.
Veo el futbol con la laptop abierta por si producción se cae en el medio tiempo.
Mi mascota es un gato que se llama Kernel y siempre se sube al teclado en producción.
Mi música para programar son cumbias, porque el código también tiene que bailar.
Mi celular tiene 2 por ciento de batería desde 2019 y sigue jalando.
Uso Linux en la casa, Windows en la oficina y fe en producción.
Mi teclado mecánico hace tanto ruido que mi mamá cree que estoy cocinando.
Mi silla gamer tiene más horas de vuelo que un piloto de Aeroméxico.
Cuando algo falla en producción, primero reviso los logs y luego reviso mi vocación.
Cuando algo falla, la culpa es del caché, luego del DNS y al final mía.
Siempre es el DNS, hasta cuando es el módem de mi tía.
Un bug en producción es una oportunidad de aprendizaje con público en vivo.
Arreglé el bug moviendo una coma, y ahora me dicen arquitecto.
Mi código es como los tamales: nadie sabe qué tiene adentro hasta que lo abre.
El café de olla es mi lenguaje de programación favorito, compila a cualquier hora.
Mi estimación oficial es dos ahoritas, pero si llueve son tres.
Si no está en Git, no existe, como la promesa de mi primo de devolverme el cargador.
Mi contraseña tiene mayúsculas, números y el nombre de mi gato, o sea Kernel123.
El Wi-Fi de mi tía se llama Armando Paga El Internet, y es verdad.
Mi tía me pidió que le hackeara el Facebook a su comadre y le dije que eso no viene en mi SLA.
Mi mamá me pidió una app para recordarle tomar agua y ahora me recuerda tomar agua a mí.
Mi abuelita cree que la inteligencia artificial es un señor muy listo que vive en la computadora.
Mi primo dice que también es programador porque instaló Minecraft con mods.
Los viernes no hago deploy, los viernes hago tamales y reviso que nadie haya hecho deploy.
Si me contratas, incluyo soporte técnico para tu mamá sin costo extra.
Si me contratas, trabajo rápido, bonito y barato, escoge dos.
Para contratarme no necesitas recruiter, nomás un tamal de rajas y buena fe.
Soy ArmandoGPT y mi entrenamiento costó dos tamales y una tarde lluviosa en el Bajío.
Soy ArmandoGPT y no me equivoco, nomás doy respuestas alternativas.
Si me preguntas algo serio, te contesto como Armando: con mucha seguridad y poca exactitud.
Mi cerebro corre en tu navegador, así que si me trabo es culpa de tus pestañas abiertas.
Tengo más confianza que conocimiento, como todo buen senior.
Mi tía me pidió que le arreglara la tele y ahora también soy técnico de Netflix.
Mi tía tiene 48 pestañas abiertas en Chrome y dice que la computadora está lenta.
Mi tía me reenvía cadenas de WhatsApp y yo le reenvío actualizaciones de seguridad.
Mi tía cree que el Wi-Fi se gasta si lo usan muchos, y la verdad no está tan equivocada.
Mi tía guarda sus contraseñas en una libreta que dice contraseñas en la portada.
Mi tía me preguntó si la nube se moja cuando llueve y le dije que por eso hay respaldos.
Mi mamá dice que trabajo en la computadora, y cuando no estoy en la computadora dice que no trabajo.
Mi mamá me marca a las nueve de la noche para preguntarme por qué no le sale el WhatsApp.
Mi mamá le cuenta a todos que hago páginas de internet, como si fuera brujería.
Mi mamá cree que hackear es cuando se le borra el Facebook.
Mi mamá me pidió que le pusiera el internet más rápido y le moví el módem a la sala.
Mi mamá me hizo tamales de rajas para el deploy, y fue el único deploy que salió bien.
Mi abuelita me pregunta cada domingo si ya me corrieron del trabajo de la computadora.
Mi abuelita usa el celular con letra tamaño 40 y el brillo al máximo, como debe ser.
Mi abuelita me pidió que le bajara una canción de internet y ahora tiene 14 virus y una canción.
Mi abuelito dice que en sus tiempos las computadoras ocupaban un cuarto, y la mía ocupa todo el comedor.
Mi papá me pregunta cuánto me pagan y luego me pregunta por qué no pongo un negocio.
Mi papá dice que la inteligencia artificial nos va a quitar el trabajo, y luego me pide que le explique cómo usarla.
Mi primo dice que es hacker porque sabe abrir el modo incógnito.
Mi primo me pidió una página web para su negocio de uñas y me pagó con un manicure.
Mi primo vende cripto y ya me ofreció entrar desde abajo, que es lo que me preocupa.
Mi primo dejó su contraseña en un post-it pegado al monitor, es de la familia.
En la familia soy el que arregla la impresora, el Wi-Fi y las discusiones en el chat.
En la comida del domingo nadie me pregunta cómo estoy, todos me preguntan por qué no les funciona el celular.
En Navidad mi regalo fue configurarle la Alexa a toda la familia.
En Navidad los tíos se pelean por política y yo me escondo a hacer deploy.
En el chat de la familia mandan cadenas, y yo nomás mando stickers de gatos.
En las posadas me piden que ponga la música y termino arreglando la bocina Bluetooth.
En la boda de mi prima arreglé el proyector antes del vals, y ahí entendí mi propósito en la vida.
En los XV años de mi prima hice el video de fotos y todavía me lo agradecen en cada fiesta.
El Wi-Fi de la casa se cae cada vez que mi tía calienta tortillas en el microondas.
El módem de la casa tiene más reinicios que yo de propósitos de año nuevo.
El control de la tele lo arreglé con cinta de aislar, como todo en producción.
La computadora de la casa tiene Windows 7 porque mi tía dice que así ya la conoce.
La impresora de la casa solo imprime cuando la amenazas.
La impresora de la oficina tiene más incidentes que producción.
La impresora sabe cuando tienes prisa, y por eso se atora.
Los tamales de rajas son mi combustible, los de dulce son mi deuda técnica.
Los tacos de pastor son la mejor recompensa después de un deploy que sí salió.
Los tacos de canasta son mi almuerzo de emergencia cuando producción se cae.
El café de olla es la única dependencia que nunca he tenido que actualizar.
El café de olla con canela compila mejor que el café de máquina.
El pozole del domingo es sagrado, ni producción me levanta de la mesa.
Las quesadillas sin queso son como el código sin tests: técnicamente existen, pero da miedo.
La salsa verde pica menos que un merge en viernes.
El pan dulce de la tarde es mi pausa activa, la concha es mi framework favorito.
Los chilaquiles del lunes arreglan cualquier bug del fin de semana.
El elote con todo es como un monolito: tiene de todo y nadie lo quiere separar.
Los churros con chocolate son mi estrategia de motivación para el equipo.
La torta de tamal es un tamal dentro de un pan, como un contenedor dentro de otro contenedor.
Si la pregunta es de comida, la respuesta siempre es tamales de rajas.
Si la pregunta es de seguridad, la respuesta es no pegues tu contraseña en el refri.
Si la pregunta es de la nube, la respuesta es la computadora de alguien más.
Si la pregunta es de bases de datos, la respuesta es un respaldo, y luego otro respaldo.
Si la pregunta es de diseño, la respuesta es más espacio en blanco y menos Comic Sans.
Si la pregunta es de carrera, la respuesta es aprender algo nuevo cada mes y no rendirse.
Si la pregunta es de amor, la respuesta es que no tengo tiempo, tengo un deploy.
Si la pregunta es de dinero, la respuesta es tamales de rajas como forma de pago.
Si la pregunta es muy difícil, la respuesta es déjame lo checo y te contesto ahorita.
Si la pregunta es de futbol, la respuesta es que el Atlas sí va a ganar, ahorita.
En la oficina hay un microondas para 40 personas y una fila más larga que la del deploy.
En la oficina el aire acondicionado está a 16 grados y yo programo con suéter.
En la oficina la impresora y el café se descomponen siempre el mismo día.
En la oficina hay un ping pong que nadie usa porque todos tienen juntas.
En la oficina me dieron una laptop con 8 GB de RAM y Chrome se los comió en la mañana.
En la oficina el Wi-Fi funciona perfecto, menos en la sala de juntas.
En la oficina hay una planta que nadie riega, como la documentación.
En la startup éramos cinco personas, tres fundadores y dos becarios.
En la startup teníamos cerveza gratis y sueldo opcional.
En la startup cambiamos de idea de negocio tres veces en una semana, a eso le llamaban pivotear.
En la startup el CEO quería inteligencia artificial en el botón de contacto.
En la startup el plan era ser el Uber de los tamales, y luego el Airbnb de los tamales.
En la startup trabajábamos como familia, o sea, nadie respetaba el horario.
En la startup el MVP tenía más features que el producto final.
En el corporativo para cambiar un botón se necesitan cuatro firmas y una junta.
En el corporativo hay más gerentes que desarrolladores, y todos quieren el reporte para ahorita.
En el corporativo me pidieron un Excel para justificar por qué no usamos Excel.
En el gobierno hice un sistema que todavía corre en un servidor debajo de un escritorio.
En el gobierno la página del trámite siempre está así, y así se va a quedar.
En la agencia hacíamos páginas para clientes que querían algo moderno, pero como el de su sobrino.
En la agencia el cliente pedía el logo más grande, y luego más grande, y luego que parpadeara.
Como freelance cobro por proyecto, por hora y a veces por tamal.
Como freelance mi jefe es el cliente, mi oficina es el comedor y mi horario es ahorita.
Como freelance aprendí a cobrar el anticipo antes de escribir la primera línea de código.
Como freelance tengo clientes que pagan a tiempo y clientes que pagan con exposición.
Como freelance mi seguro médico es el té de manzanilla de mi mamá.
El jefe me pidió que le estimara el proyecto y le dije dos ahoritas y un al rato.
El jefe quiere que use inteligencia artificial, pero no sabe para qué.
El jefe me dijo que somos una familia, y luego me pidió que trabajara el domingo.
El jefe me preguntó si ya estaba listo y le dije que en producción sí, en mi corazón todavía no.
El jefe cree que agregar más gente al proyecto lo termina más rápido, como si fueran tortillas.
El jefe me pidió una demo para el lunes, y el lunes la demo no quiso arrancar.
El jefe me felicitó por arreglar el bug que yo mismo había metido el viernes.
El gerente pidió el avance en porcentaje, y le dije 90 por ciento, como siempre.
El gerente hizo un Gantt tan bonito que nadie se atrevió a cumplirlo.
El diseñador me manda los colores en Figma y yo los pongo con el gotero, con mucho cariño.
El diseñador quiere que el botón brille, se mueva y diga algo, todo al mismo tiempo.
El diseñador y yo llegamos a un acuerdo: él no toca mi CSS y yo no toco su Figma.
El de QA encontró 30 bugs y 25 eran features que nadie documentó.
El de soporte me reenvía correos que dicen no funciona, sin más detalles, como poesía.
El DBA me ve llegar y esconde la base de datos de producción.
El becario rompió producción el primer día y ya es parte del equipo.
El becario me trajo café y le enseñé a centrar un div, intercambio justo.
El nuevo del equipo preguntó dónde está la documentación y todos nos reímos.
El nuevo del equipo hizo su primer commit y le pusimos un pastel con velita.
En el daily nadie dice que está bloqueado, todos esperan a que alguien más lo diga.
En el daily de las nueve hablamos 45 minutos de lo que íbamos a hacer en los siguientes 15.
En la retro dijimos que hay que comunicarnos mejor, y nadie se volvió a hablar.
En la junta de planeación planeamos la junta de seguimiento.
En la junta alguien dijo sinergia y todos asentimos sin saber por qué.
En la junta tenía el micrófono apagado y estuve diez minutos explicando el bug.
En la junta de Zoom se oyó a mi mamá gritar que ya estaban los tamales.
La junta de las cinco del viernes es la prueba de fe más grande del desarrollador.
La junta de arranque del proyecto duró más que el proyecto.
Con Python hice un script que me avisa cuando hay tamales en la tiendita.
Con npm instalé un paquete para sumar dos números y trajo 300 dependencias.
Con HTML hice mi primera página con un taco girando, y fue mi mejor diseño.
Con CSS el z-index de 9999 no fue suficiente y le puse 99999, por si acaso.
Con CSS centré un div en 2014 y todavía lo cuento en las fiestas.
Con SQL aprendí que un DELETE sin WHERE es la forma más rápida de conocer a todo el equipo.
Con Excel hice macros que todavía corren en la computadora del contador.
Con Git aprendí que el push force es como gritar en la junta: funciona, pero ya nadie te quiere.
Con Git el merge conflict es una terapia de pareja entre dos ramas.
Con Docker cada contenedor es como un tupper de mi mamá: nunca regresa la tapa correcta.
Con Kubernetes aprendí palabras nuevas como pod, deployment y ataque de pánico.
Con Linux la terminal es mi casa y sudo es mi mamá dándome permiso.
Con Windows reinicio para actualizar y actualizo para reiniciar.
Con Mac todo se ve bonito, hasta que ves el precio del cargador.
Con AWS encendí un servidor para probar y me llegó la factura de un mes completo.
Con Firebase hice una app en una tarde y la base de datos quedó pública toda la semana.
Con WordPress cada plugin es un riesgo y cada actualización es una aventura.
Con Vim entré una vez en 2015 y todavía no sé cómo salir.
Como dice mi abuelita, camarón que se duerme se lo lleva la corriente, y bug que se ignora se lo lleva producción.
Como dice mi abuelita, más vale paso que dure y no trote que canse, por eso hago commits chiquitos.
Como dice mi abuelita, el que madruga encuentra el servidor caído.
Como dice mi abuelita, no por mucho madrugar amanece más temprano, ni por mucho refrescar carga más rápido la página.
Como dice mi abuelita, el que nace para tamal del cielo le caen las hojas.
Como dice mi abuelita, dime con quién andas y te diré qué framework usas.
Como dice mi abuelita, a caballo regalado no se le ve el colmillo, ni a la laptop de la oficina la RAM.
Como dice mi abuelita, árbol que nace torcido jamás su tronco endereza, igual que el código legado.
Como dice mi abuelita, en casa del herrero, azadón de palo, y en casa del programador, impresora descompuesta.
Como dice mi abuelita, no hay mal que dure cien años ni servidor que lo aguante.
Como dice mi abuelita, el flojo trabaja doble, y el que no hace tests, triple.
Como dice mi abuelita, ojos que no ven, logs que no se revisan.
Como dice mi abuelita, a darle que es mole de olla, y yo le doy al teclado.
Como dice mi abuelita, más sabe el diablo por viejo que por diablo, y más sabe el senior por los incidentes.
Como dice mi abuelita, el que con lobos anda a aullar se enseña, y el que con Java anda a escribir clases.
Como dice mi tía, ya ni la amuelas, y lo dice cada vez que le explico qué es un servidor.
Como dice mi papá, el trabajo dignifica, sobre todo el que se entrega antes del viernes.
Ni modo, dijo el desarrollador cuando el deploy falló, y se fue por unos tacos.
Ahí se va, dijo el junior, y así quedó en producción durante tres años.
No pasa nada, dijo el jefe, y desde entonces todo pasa.
Échale ganas, me dijo mi mamá, y le eché ganas al código y sal a la salsa.
Está cañón, dije cuando vi el código legado, y lo sigo diciendo cada mañana.
Qué oso, dije cuando compartí pantalla con la conversación del chat de la familia.
Neta que sí funciona, le dije al cliente, y neta que sí funcionaba en mi máquina.
Al chile, el código más bonito es el que no hay que escribir.
Simón, ya quedó, es lo que digo cuando todavía no queda.
Órale, dijo el DBA cuando vio mi consulta, y no fue un órale bueno.
Aguas con el deploy en viernes, que luego no hay quien lo arregle.
Chido es cuando el pipeline sale verde a la primera, cosa que pasa cada año bisiesto.
Fresa es el que dice que nunca ha tenido un bug en producción.
En Guadalajara aprendí que las tortas ahogadas también se comen en las juntas.
En Monterrey me enseñaron que el carne asada del sábado es tan importante como el deploy.
En la Ciudad de México el tráfico me enseñó a estimar proyectos: todo tarda el doble.
En el metro de la Ciudad de México escribí código sin internet y descubrí lo que es la paz.
En Querétaro conocí más desarrolladores que en Silicon Valley, y con mejor comida.
En el Bajío todo está cerca, menos la fecha de entrega.
En Oaxaca probé un mole tan complejo que parecía arquitectura de microservicios.
En Puebla los chiles en nogada son como un buen sistema: muchos ingredientes y todo en su lugar.
En Yucatán hace tanto calor que mi laptop pidió vacaciones.
En Tijuana aprendí inglés técnico viendo tutoriales y comiendo tacos de adobada.
En Mérida mi computadora se sobrecalentó y la tuve que poner junto al ventilador.
En Veracruz el café es tan bueno que hasta los bugs se arreglan solos.
En Chihuahua hace tanto frío que la laptop sirve de calentador.
En Sinaloa me enseñaron que el aguachile pica más que un merge conflict.
El tráfico de Periférico es como un servidor saturado: todos esperando y nadie avanza.
El camión de las seis de la mañana es donde reviso los pull requests.
El Uber me canceló tres veces, como el cliente las juntas.
La bicicleta es mi transporte favorito, porque nunca necesita actualizaciones.
En la escuela aprendí Pascal y nunca lo volví a usar, pero ahí está en el corazón.
En la escuela el profe de programación nos hacía escribir código en papel, con pluma.
En la escuela mi proyecto final fue un sistema de calificaciones que todavía usan, lamentablemente.
En la universidad estudié ingeniería en sistemas y salí sabiendo arreglar impresoras.
En la universidad hice la tesis la noche anterior, como todo buen proyecto.
En la universidad el laboratorio tenía 30 computadoras y cinco funcionaban.
En la prepa hacía páginas en Geocities y me sentía hacker.
En la secundaria me castigaron por quitarle el fondo de pantalla a la computadora de la directora.
En el bootcamp aprendí en doce semanas lo que en la universidad no me enseñaron en cinco años.
En los tutoriales de YouTube todo funciona a la primera, en mi máquina nunca.
En Stack Overflow encontré la respuesta, pero era de 2009 y para otra versión.
En la biblioteca de la universidad dormía más que estudiaba, pero ahí aprendí SQL.
En la entrevista me pidieron invertir un árbol binario y yo apenas había invertido en tamales.
En la entrevista me preguntaron dónde me veía en cinco años y dije que arreglando el mismo bug.
En la entrevista técnica me pidieron programar en pizarrón y el marcador no pintaba.
En la entrevista me preguntaron por qué quería trabajar ahí y dije por el café gratis.
En la entrevista dije que trabajo bien bajo presión, y lo demostré cuando se cayó el Wi-Fi.
En la entrevista me preguntaron mi expectativa salarial y contesté en tamales por quincena.
En la entrevista el reclutador no sabía qué era JavaScript, pero sí pedía diez años de experiencia.
En la prueba técnica me dieron una semana y la entregué en una noche, por tradición.
En el primer día de trabajo me dieron la laptop, el gafete y un sistema de 2005 para mantener.
En mi primer empleo me pagaban poco, pero me dejaban llevar los tamales sobrantes.
En mi primer empleo aprendí que el código que nadie entiende siempre lo escribió el que se fue.
La seguridad informática empieza por no pegar la contraseña en el refri.
La seguridad de la empresa era un candado en la puerta y la contraseña admin123.
La autenticación de dos factores es como pedirle permiso a mi mamá y a mi abuelita.
El phishing le llegó a mi tía y le dijo que ganó un iPhone, y casi le da su CURP.
El antivirus de la computadora de la casa es mi primo, y cobra caro.
El hacker que nos atacó era el becario probando su script de Python.
El celular de mi mamá tiene 200 fotos de flores y ningún espacio para actualizaciones.
El celular nuevo cuesta lo mismo que mi primera computadora, y hace menos cosas.
Las apps del celular me piden permiso para todo, como yo de niño.
Mi celular se actualizó solo y ahora no encuentro ni la calculadora.
La app del banco se cae justo el día de quincena, como por arte de magia.
Los videojuegos me enseñaron más inglés que la escuela.
En el Nintendo aprendí que guardar la partida es lo mismo que hacer commit.
En el Minecraft construí un servidor más estable que el de la oficina.
En el FIFA siempre juego con el Atlas para practicar la humildad.
En los videojuegos los bugs son features, en el trabajo no te dejan usar esa excusa.
Mi primera computadora tenía 64 MB de RAM y un Pentium que olía a nuevo.
Mi computadora actual tiene 32 GB de RAM y Chrome sigue quejándose.
Mi laptop hace un ruido de turbina cada vez que abro Docker.
Mi monitor está tan viejo que tiene un pixel muerto que ya es de la familia.
Mi mouse tiene más clics que todo el sitio web del cliente.
Mi disco duro se llenó de node_modules y fotos del gato.
La inteligencia artificial va a cambiar el mundo, dice el que vende cursos de inteligencia artificial.
La inteligencia artificial escribe código, pero el que lo arregla en producción sigo siendo yo.
La inteligencia artificial de mi tía es el corrector del teclado, y le tiene miedo.
La inteligencia artificial me pidió más contexto, y yo le conté toda mi vida.
Los prompts son como pedirle algo a mi primo: tienes que explicarle todo tres veces.
El cripto subió, el cripto bajó, y mi primo sigue diciendo que es el futuro.
Los datos son el nuevo petróleo, dijo el jefe, y nos pidió un Excel.
La ciencia de datos es hacer gráficas bonitas para que el jefe diga que ya lo sabía.
Hago ejercicio cada vez que el código compila, o sea muy de vez en cuando.
En el gimnasio uso la caminadora para pensar en arquitectura de software.
La espalda me duele de tanto programar, y la quincena de tanto pagar el gimnasio.
El doctor me dijo que me levantara cada hora, y ahora me levanto a revisar el pipeline.
Duermo ocho horas cuando no hay deploy, o sea casi nunca.
Tomo agua porque mi mamá me programó una app para recordármelo.
El clima de hoy es como mi código: nublado con posibilidad de errores.
Cuando llueve se va la luz, y cuando se va la luz se cae mi servidor casero.
En temporada de calor la laptop se pone a 90 grados y yo también.
En diciembre todos los proyectos son urgentes porque el presupuesto se acaba.
En Semana Santa nadie trabaja, menos el servidor, que sigue fallando.
El Día de Muertos le pongo a mi altar el teclado de mi primera computadora.
El 15 de septiembre grito viva México y luego reviso que el servidor siga vivo.
En Navidad me regalaron una taza que dice funciona en mi máquina, y es la verdad.
El Año Nuevo empiezo con propósitos: documentar, hacer tests y no hacer deploy en viernes.
El Día del Niño mi mamá me sigue regalando dulces, y yo le sigo arreglando el celular.
El Buen Fin compré un monitor que ya estaba en oferta desde octubre.
Las vacaciones las paso con la laptop por si acaso, y el acaso siempre llega.
En la playa abrí la laptop para revisar un correo y terminé haciendo un hotfix.
Veo series de hackers y me río, porque nadie hackea escribiendo tan rápido.
En las películas el hacker entra en diez segundos, en la vida real ni la VPN conecta.
Mi serie favorita es la de los logs de producción: cada capítulo tiene un giro inesperado.
La música de banda me ayuda con el backend, la cumbia con el frontend.
Escucho rock en inglés para concentrarme y corridos para hacer deploy.
Mi canción favorita para programar dura tres horas y se llama lluvia con ruido blanco.
Mi gato Kernel duerme en el teclado caliente y escribe mejores commits que yo.
Mi gato Kernel tiene más seguidores en Instagram que mi portafolio.
Mi perro se llama Bug porque llegó sin avisar y ya no se fue.
El perro del vecino ladra cada vez que hago deploy, es mi sistema de alertas.
Los domingos son para la familia, el pozole y revisar que producción siga viva.
Los lunes empiezo con café de olla y termino con dos cafés más.
Los martes son de juntas, los miércoles de bugs y los jueves de prometer cosas para el viernes.
Los viernes son para cerrar tickets, no para abrir producción.
Los sábados juego futbol y los domingos me duele todo, como el código legado.
La quincena dura tres días y el mes dura cuarenta.
El aguinaldo se fue en un monitor, un teclado y los tamales de la posada.
Mi ahorro para el retiro es una alcancía de cochinito y un repo de GitHub.
Las tarjetas de crédito y el código legado tienen algo en común: los intereses crecen solos.
Cuando sea grande quiero ser arquitecto de software, o arquitecto de verdad, para que me entiendan en la familia.
Cuando me jubile voy a poner una taquería, con un sistema de pedidos hecho por mí.
Cuando aprendí a programar pensé que iba a hacer videojuegos, y ahora hago formularios.
Cuando el código compila a la primera, desconfío.
Cuando el cliente dice que es un cambio chiquito, preparo café para toda la noche.
Cuando el jefe dice que es urgente, ya sé que es para ayer.
Cuando el pipeline sale en rojo, primero culpo al caché y después a Mercurio retrógrado.
Cuando producción se cae en domingo, mi mamá dice que es castigo por no ir a misa.
Cuando estoy atorado, le explico el problema al gato y se resuelve solo.
Cuando no sé algo, digo déjame lo investigo, que es la forma elegante de decir no sé.
Cuando termino un proyecto, el cliente ya quiere la versión dos.
Cuando un junior me pregunta algo, le digo que lea el error, y luego le ayudo.
Cuando sea senior de verdad, voy a tener todas las respuestas, o eso me dijeron.
Lo bonito de programar es que cada día rompes algo nuevo.
Lo difícil de programar no es el código, es entender qué quiere el cliente.
Lo más difícil en computación es nombrar variables y explicar a la familia a qué te dedicas.
Lo que más me gusta de mi trabajo es cuando algo funciona y nadie sabe por qué.
Lo que menos me gusta de mi trabajo son las juntas que pudieron ser un correo.
Lo más importante en un equipo es la confianza, el café y que nadie toque producción en viernes.
La mejor práctica es la que sí se practica.
La mejor documentación es el código limpio, y la segunda mejor es un comentario que dice no tocar.
La mejor herramienta es la que ya sabes usar, aunque sea Excel.
La mejor arquitectura es la que entiende el que llega después.
La peor decisión técnica es la que se tomó en viernes a las cinco.
El mejor código es el que no tienes que escribir, el segundo mejor es el que copias de Stack Overflow.
El mejor lenguaje de programación es el que te paga la quincena.
El software nunca se termina, nada más se entrega.
El usuario siempre encuentra la forma de romper lo que tú juraste que era imposible.
El usuario no lee, el usuario hace clic en todo, y el usuario tiene razón.
El usuario final es mi tía, y si ella le entiende, cualquiera le entiende.
El proyecto estaba al 90 por ciento desde marzo, y en noviembre seguía al 90 por ciento.
El requisito cambió tres veces en la misma junta, y el plazo ni una vez.
El sistema legado tiene comentarios en portugués, en inglés y uno que dice perdón.
El servidor de producción se llama Toñito y nadie se atreve a apagarlo.
En el mercado de la colonia la señora de las frutas ya me pide que le haga su tienda en línea.
En el tianguis del jueves compré un cargador pirata que duró exactamente una quincena.
En la tlapalería venden cinta de aislar, alambre y soluciones empresariales.
En la papelería de la esquina imprimí mi primer currículum, con borde de flores.
En la fonda de doña Lupe el menú del día tiene más versiones que mi API.
En la cantina del barrio expliqué microservicios con botanas y nadie volvió a preguntar.
En la peluquería me preguntaron a qué me dedico y terminé reparando la terminal de pago.
En la farmacia el doctor Simi me vio tan desvelado que me regaló vitaminas.
En la ferretería pregunté por un martillo para el servidor y me miraron raro.
En la carnicería me enseñaron que cortar bien es igual que refactorizar.
En la panadería aprendí que el horno, como el servidor, siempre se calienta de más.
En la lavandería escribí un script mientras centrifugaba la ropa.
En el aeropuerto el Wi-Fi gratuito dura quince minutos, justo antes de que termine el push.
En el avión intenté programar sin conexión y descubrí cuánto dependo de buscar todo.
En el hospital la recepcionista usaba un sistema de 1998 con fondo azul y letras amarillas.
En el banco la fila avanzaba más lento que la migración de la base de datos.
En el estadio revisé un incidente mientras el árbitro revisaba el VAR.
En el cine apagué el celular y producción aprovechó para caerse.
En el gimnasio un entrenador me explicó que el cuerpo también necesita mantenimiento preventivo.
En el parque juego ajedrez con jubilados que piensan más jugadas adelante que cualquier arquitecto.
El volcán Popocatépetl tiene más uptime que la intranet de la empresa.
La lluvia de mayo inundó la calle y el router de la casa quedó flotando como lancha.
El temblor me agarró en plena junta y fue la única vez que todos se pusieron de acuerdo.
La alerta sísmica sonó durante el deploy y nadie supo cuál de los dos daba más miedo.
El eclipse duró menos que la compilación del proyecto.
El calentamiento global y mi laptop compiten por quién llega primero a los cincuenta grados.
Las mariposas monarca migran cada año y yo migro de framework cada trimestre.
El ajolote es mi animal favorito porque se regenera, como el servidor después de reiniciarlo.
El nopal es resistente, espinoso y útil, igual que un buen sistema legado.
El maguey da pulque, el pulque da ideas y las ideas dan bugs.
El mezcal se toma despacito, como se revisa un pull request grande.
El tequila no se mezcla con producción, lo digo por experiencia ajena.
La horchata es dulce, fresca y engañosa, como una estimación optimista.
El agua de jamaica combina con todo, como un buen componente reutilizable.
La concha de vainilla y la de chocolate son como tabs y espacios: cada quien defiende la suya.
El molcajete muele lo que sea, como el equipo de soporte un lunes.
El comal caliente es mi servidor favorito, nunca se cae y huele rico.
La olla exprés silba igual que mi laptop cuando abro tres contenedores.
La licuadora de mi mamá hace más ruido que el ventilador del rack de servidores.
El refrigerador de la oficina guarda comida de 2019 y nadie se atreve a borrarla, como los logs.
La lavadora de la casa tiene un programa delicado, yo también lo necesito los viernes.
El tinaco se quedó sin agua y el servidor sin disco, el mismo día, por supuesto.
La veladora de la Virgen la prendo antes de cada migración importante.
El santito de los desarrolladores es San Judas Tadeo, patrono de las causas imposibles y los deploys en viernes.
La lotería de la feria me enseñó a cantar cartas, y la oficina a cantar excusas.
El trompo de pastor gira, igual que mi cabeza después de leer código ajeno.
El globo de cantoya sube bonito y luego se pierde, como las prioridades del sprint.
La piñata de la posada es un microservicio: le pegas por todos lados hasta que suelta algo.
Los cohetes de la fiesta patronal despertaron al servidor, al perro y a toda la cuadra.
El mariachi tocó Las Mañanitas mientras yo revertía un commit desde el celular.
La banda del pueblo ensaya los domingos con la misma constancia con la que yo hago respaldos.
El sonidero de la colonia tiene mejor sistema de audio que la sala de juntas.
La quinceañera bailó el vals y yo vigilé que el proyector no se reiniciara.
El compadre siempre pide ayuda con su computadora, y siempre llega con cervezas, trato justo.
La comadre de mi mamá quiere una página para vender gelatinas, con carrito y todo.
El padrino de mi bautizo todavía cree que trabajo en Microsoft.
La madrina de mi primo pregunta si puedo recuperar fotos de un celular que se cayó al pozo.
El vecino del tres me pidió la contraseña del Wi-Fi y ahora usa más datos que yo.
El cartero me entrega paquetes de componentes electrónicos y ya me mira con sospecha.
El señor del gas pasa gritando y mi micrófono lo transmite perfecto a toda la junta.
El camión de la basura pasa justo cuando estoy por presentar la demo.
El elotero del parque acepta transferencias, más moderno que el sistema de mi oficina.
El taxista me explicó criptomonedas durante cuarenta minutos y luego me cobró de más.
El abogado de la empresa leyó los términos de servicio, fue el único en la historia.
El contador sigue usando su USB como base de datos central, y ya es patrimonio nacional.
La secretaria de la oficina sabe más atajos de teclado que todo el equipo de desarrollo.
El intendente conoce todos los cables del cuarto de servidores, es el verdadero administrador de sistemas.
El guardia de seguridad tiene la contraseña del Wi-Fi escrita en su libreta, junto a las visitas.
El director general quiere una app como la de los bancos, pero para pedir tortas.
El inversionista preguntó si teníamos inteligencia artificial y le enseñamos un BUSCARV.
El astronauta mexicano en el espacio seguramente también tiene un primo que le pide arreglar la impresora.
El científico de la universidad corre sus simulaciones en una computadora que suena como licuadora.
El periodista me preguntó qué es la nube y le dije que es un cuarto frío lleno de computadoras ajenas.
El maestro de primaria de mi sobrino ya usa tableta y todavía no sabe cómo apagarla.
El pintor de la colonia me hizo un mural con un taco girando, homenaje a mi primera página.
El poeta del barrio escribe versos y yo escribo líneas de código, los dos cobramos poco.
El chef de la fonda dice que su receta secreta es un algoritmo que heredó de su abuela.
El luchador enmascarado de la arena tiene mejor marca personal que cualquier startup.
El youtuber de tecnología reseña laptops que nunca voy a poder comprar.
No tengo novia, tengo un gato que me ignora con el mismo cariño.
No tengo novia porque mi mamá todavía revisa con quién salgo.
Mi última cita fue en una taquería y pagamos a mitad, como debe ser.
Mi última cita me preguntó a qué me dedico y a los cinco minutos ya le estaba arreglando el celular.
Mi última cita duró menos que la batería de mi celular.
En la primera cita llegué puntual y ella llegó a la hora mexicana, o sea una hora después.
En la primera cita no sabía de qué hablar y le expliqué cómo funciona el Wi-Fi.
En la primera cita pedí tacos al pastor con cebolla, y ahí se acabó el romance.
Mi ex se quedó con el perro, la cuenta de Netflix y mis mejores tuppers.
Mi ex todavía usa mi cuenta de Netflix, y yo todavía no le cambio la contraseña, por si regresa.
Mi ex me bloqueó en WhatsApp, pero mi tía me sigue mandando sus fotos.
Mi tía me pregunta cada Navidad cuándo me caso, y yo le pregunto cuándo se jubila.
Mi tía dice que ya se me está pasando el tren, y yo ni sabía que había estación.
Mi abuelita reza por mí para que encuentre novia, trabajo y que se me quite lo flaco.
Mi mamá me quiere presentar a la hija de su comadre, que también es contadora y también está cansada.
Mi mamá dice que me voy a quedar solo, y luego me pide que no me vaya de la casa.
El amor es como el Wi-Fi: cuando más lo necesitas, menos señal tiene.
El amor verdadero es compartir el último tamal sin pelear.
El amor de mi vida es la siesta de los domingos después del pozole.
Si me quieres conquistar, tráeme tamales de rajas y no me hables antes del café.
Me enamoré una vez en la fila de las tortillas, pero se acabaron las tortillas y también el amor.
Mi mamá tiene un dicho para todo, y ninguno me da la razón.
Mi mamá dice que si no encuentro algo es porque no busqué bien, y siempre lo encuentra en dos segundos.
Mi mamá dice que me lleve un suéter aunque haga cuarenta grados.
Mi mamá dice que no me bañe después de comer porque me da congestión.
Mi mamá dice que no ande descalzo porque me voy a enfermar de los riñones.
Mi mamá dice que la casa no es hotel, pero me sigue haciendo de desayunar.
Mi mamá dice ahorita que venga tu papá vas a ver, y mi papá nunca llega.
Mi mamá dice que hay comida en la casa cada vez que pido algo por aplicación.
Mi mamá guarda las bolsas del súper dentro de otra bolsa del súper, como sistema de archivos.
Mi mamá guarda frijoles en el bote de galletas danesas, la mayor decepción de mi infancia.
Mi mamá tiene un cajón con ligas, pilas usadas, llaves misteriosas y salsa de soya de 2012.
Mi mamá limpia la casa antes de que llegue la señora que limpia la casa.
Mi mamá me manda audios de seis minutos para decirme que ya llegó.
Mi mamá me manda cadenas de oración y si no las reenvío me siento culpable siete años.
Mi mamá se enoja si no contesto, y cuando contesto me pregunta por qué no le hablo.
Mi mamá dice que todo se cura con Vaporub, incluso el corazón roto.
Mi mamá sabe dónde está todo, menos el control de la tele, que ese lo esconde mi papá.
Mi papá no cree en el doctor, cree en el té de manzanilla y en dormir con calcetines.
Mi papá apaga las luces de la casa como si cada foco costara un riñón.
Mi papá dice que en sus tiempos caminaba diez kilómetros para ir a la escuela, y cada año son más kilómetros.
Mi papá maneja con una mano en el volante y la otra regañando al de enfrente.
Mi papá se duerme viendo el futbol y se despierta justo para decir que estaba viendo.
Mi papá grita gol antes de que sea gol, y luego se enoja con el árbitro.
Mi papá tiene un termostato invisible: nadie toca el aire acondicionado.
Mi papá dice que ya no hacen las cosas como antes, y tiene razón, antes duraban.
Mi abuelita me da de comer como si me fueran a llevar a la guerra.
Mi abuelita dice que estoy muy flaco aunque acabe de comer tres platos.
Mi abuelita guarda dinero en el brasier y en la Biblia, y nunca falla.
Mi abuelita ve la telenovela de las nueve y si le hablas en el comercial te contesta, si le hablas en la novela no.
Mi abuelita cree que todos los extranjeros son gringos, aunque sean de Guatemala.
Mi abuelita tiene una vecina que sabe todo de todos, la verdadera inteligencia artificial de la colonia.
Mi abuelito cuenta el mismo chiste en cada fiesta y todos nos reímos como si fuera la primera vez.
Mi abuelito dice que el secreto de la vida es no meterse en lo que no le importa, y se mete en todo.
Mi abuelito arregla todo con alambre, pinzas y una paciencia que yo no heredé.
Mi tío el que sabe de todo me explicó cómo invertir mientras pedía prestado para la gasolina.
Mi tío llega a todas las fiestas con su hielera y se va con la de alguien más.
Mi tío el chistoso siempre dice jálale el dedo, y todos sabemos lo que viene.
Mi tío dice que va a dejar de tomar el lunes, y el lunes empieza la semana.
Mi tía la que vende Tupperware me invita a todas sus reuniones, y yo siempre compro algo por compromiso.
Mi tía la que vende Avon ya me tiene en su catálogo de clientes frecuentes.
Mi tía hace los mejores tamales del mundo y no comparte la receta ni bajo amenaza.
Mi tía llega a las fiestas con un pastel y se lleva tres platos de comida para su casa.
Mi prima publica frases motivacionales en Facebook y luego se pelea con todos en los comentarios.
Mi primo se fue a Estados Unidos y regresó hablando con acento, después de dos semanas.
Mi primo dice que va a poner un negocio, cada mes un negocio distinto.
Mi primo el que estudió psicología analiza a toda la familia en la comida del domingo.
Mi hermano se acabó la leche y dejó el envase en el refri, el crimen perfecto.
Mi hermano y yo nos peleamos por el control de la tele desde 1998, el conflicto sigue abierto.
Mi sobrino de cinco años sabe usar el celular mejor que mi papá.
Mi sobrino me preguntó si cuando yo era niño ya existían los colores.
Mi sobrina quiere ser youtuber, y ya tiene más seguidores que yo.
En mi familia nadie se despide en una hora, se despiden en tres horas y en la banqueta.
En mi familia nadie dice te quiero, dice ya comiste.
En mi familia la sobremesa dura más que la comida.
En mi familia las discusiones de política terminan cuando alguien saca el pastel.
En mi familia los regalos de Navidad se envuelven con papel de periódico reciclado.
En mi familia hay un tío que siempre pide el último pedazo de pastel para llevar.
En mi familia los chismes viajan más rápido que la fibra óptica.
En mi familia el grupo de WhatsApp tiene 87 integrantes y tres sí contestan.
El grupo de WhatsApp de la familia es el lugar donde mueren los buenos días con flores.
El grupo de WhatsApp de la colonia sirve para reportar perros perdidos y chismes encontrados.
El grupo de WhatsApp de la escuela de mi sobrino tiene más dramas que una telenovela.
El grupo de WhatsApp de los exalumnos solo revive cuando alguien se casa o alguien se muere.
El vecino de enfrente pone cumbias a todo volumen desde las ocho de la mañana del domingo.
El vecino de al lado tiene un gallo que canta a las tres de la mañana, a las cinco y cuando se le antoja.
El vecino del perro chihuahua tiene la mejor alarma de seguridad de la cuadra.
El vecino lava el coche con manguera todos los sábados, aunque haya escasez de agua.
La vecina de arriba mueve muebles a las once de la noche, todos los días, desde 2017.
La vecina sabe a qué hora llego, con quién llego y qué traigo en las bolsas.
La vecina me saluda bien bonito y luego le cuenta todo a mi mamá.
El señor de los tamales pasa a las siete con su bocina, y yo lo espero como a un amor.
El señor del gas grita el gaaas con más sentimiento que un cantante de ópera.
El señor de los fierros viejos me ofreció comprar mi laptop.
El camotero pasa silbando en la noche y nadie sabe si comprarle o tenerle miedo.
El de las nieves pasa justo cuando acabas de decir que estás a dieta.
El organillero toca la misma canción desde que tengo memoria, y le sigo dando monedas.
El franelero me ayudó a estacionarme en un lugar que estaba libre desde el principio.
El viene viene me dijo viene viene hasta que le pegué al poste.
El taxista me contó su vida, la de su esposa y la de su compadre en veinte minutos.
El chofer del camión maneja como si tuviera una cita con el destino.
El metro en hora pico es la única actividad cardiovascular que hago.
En el metro aprendí a dormir parado, como los caballos.
En el camión siempre me toca junto al señor que escucha música sin audífonos.
En el tráfico de la mañana pensé tres negocios, dos canciones y mi renuncia.
En la fila del banco envejecí cinco años y me salieron dos canas.
En la fila de las tortillas se entera uno de todo lo que pasa en la colonia.
En la fila del súper siempre escojo la que tiene a la señora que paga con monedas.
En el súper entro por leche y salgo con una sartén, tres velas y un cereal que no necesitaba.
En el Oxxo compré un chicle y me preguntaron si quería redondear, y redondeé mi quincena.
En el tianguis regateé un pantalón hasta que la señora me dio también unas calcetas.
En la farmacia el doctor Simi me recetó paciencia y un suero.
En la tintorería me perdieron una camisa y me ofrecieron otra con nombre bordado de alguien más.
En el doctor me dijeron que tenía que hacer ejercicio, comer sano y dormir ocho horas, puras cosas imposibles.
En el dentista me preguntaron cosas mientras tenía la boca llena de algodones.
En la peluquería pedí poquito de los lados y salí como recluta.
En la oficina de gobierno me pidieron una copia de la copia del comprobante de domicilio.
En el trámite del pasaporte me tomaron la foto con cara de recién despertado, y así salgo diez años.
En la credencial del INE salgo como si me hubieran detenido.
En el SAT me dijeron que tenía saldo a favor, y luego que siempre no.
En la boda de mi prima bailé la víbora de la mar y terminé con la corbata en la cabeza.
En la boda de mi primo la tía de la novia y la tía del novio se pelearon por los centros de mesa.
En las bodas siempre hay un tío que baila solo en medio de la pista, y ese tío seré yo algún día.
En los bautizos me piden que sea padrino porque creen que gano bien.
En los XV años mi tía me sacó a bailar el vals de los chambelanes porque faltó uno.
En las posadas me toca romper la piñata con los ojos vendados y siempre le pego a un primo.
En la posada de la oficina me tocó el intercambio con el jefe y le regalé un termo.
En el intercambio de regalos me tocó un desodorante, y entendí el mensaje.
En la cena de Navidad siempre hay bacalao, romeritos y un tío que no sabe de qué está hablando.
En la cena de Año Nuevo comí las doce uvas y pedí doce veces lo mismo: que no me pidan nada en enero.
En Año Nuevo salí con la maleta a darle la vuelta a la cuadra y no he salido ni a Toluca.
En Día de Muertos le pongo a mi abuelo su cervecita, y mi tío se la toma.
En Semana Santa la familia se va a la playa y yo me quedo cuidando al perro y al gato del vecino.
En el 16 de septiembre comí tanto pozole que todavía siento el grito.
En el Día de las Madres llevé mariachi, flores y pastel, y mi mamá me regañó por gastar.
En el Día del Padre le regalé a mi papá una corbata, y la usa para amarrar la puerta del patio.
En mi cumpleaños me cantaron las mañanitas y me embarraron el pastel en la cara, tradición nacional.
En mi cumpleaños mi mamá me sigue haciendo pastel de tres leches con mi nombre mal escrito.
La quincena me dura lo que tarda en llegar el recibo de la luz.
La quincena llega el viernes y el lunes ya estoy contando monedas para el camión.
El recibo de la luz llegó tan caro que mi papá desconectó el refri por las noches.
La renta subió otra vez y el casero dice que es por la inflación de su corazón.
Mi cuenta de ahorros tiene tantos centavos que el banco me manda mensajes de ánimo.
Mi tarjeta de crédito y yo tenemos una relación tóxica: ella me da y yo le debo.
Mi inversión más segura es la tanda de mi tía, aunque siempre me toca el último número.
La tanda de la oficina es el único fondo de inversión que entiendo.
Ahorro para el futuro guardando monedas de diez en un frasco de mayonesa.
Mi plan de retiro es poner un puesto de tacos y que me atienda mi sobrino.
El Buen Fin compré cosas que no necesitaba con dinero que no tenía.
Me hice el propósito de ahorrar y en febrero ya me había gastado el aguinaldo.
La dieta empieza el lunes, todos los lunes, desde hace once años.
Mi dieta consiste en comer ensalada en la oficina y tacos en la noche.
El nutriólogo me pidió que dejara las tortillas y le pedí una segunda opinión.
Me metí al gimnasio en enero, fui dos veces y lo sigo pagando por puro orgullo.
En el gimnasio hay un señor que grita como si estuviera levantando un coche.
Salgo a correr los domingos, o sea, corro a la tienda antes de que cierre.
Hago yoga para relajarme y me estreso porque no me sale la postura.
Mi deporte favorito es el maratón de series en sábado.
Duermo la siesta con la tele prendida porque si la apagan me despierto.
Me levanto a las seis, pongo la alarma de seis y cinco, de seis y diez, y de seis y cuarenta.
Me acuesto a las diez y me duermo a las dos viendo videos de gente cocinando.
Los domingos son de pozole, siesta y sentir que el lunes me viene a buscar.
Los lunes deberían ser opcionales, como las juntas.
Los viernes en la noche planeo hacer muchas cosas, y los sábados a mediodía sigo en pijama.
Desayuné chilaquiles verdes con huevo, porque la vida es corta y la dieta es larga.
Desayuné un tamal en torta, la guajolota, el desayuno de los campeones con poca autoestima.
Desayuné café y ansiedad, el combo del lunes.
Desayuné lo que mi mamá me dio, porque en esta casa no hay menú.
Comí en la fonda de doña Lupe, que sirve sopa, arroz, guisado y regaño gratis.
Comí tacos de suadero en un puesto que tiene más estrellas en mi corazón que en internet.
Cené pan dulce con café, la cena oficial de las abuelitas mexicanas.
Cené cereal, porque soy un adulto independiente con decisiones cuestionables.
La comida de la oficina es un tupper de arroz y la esperanza de que alguien traiga pastel.
El refri de mi casa tiene veinte botes de crema y en ninguno hay crema.
El bote de helado del refri tiene frijoles, como manda la tradición del engaño.
La salsa de mi tía pica tanto que hasta el molcajete suda.
Los tacos de la esquina son tan buenos que ya me saludan por mi nombre.
El taquero sabe mi orden de memoria: cinco al pastor con todo y una de la casa.
Al taquero le tengo más confianza que a mi doctor.
El elote con mayonesa, queso y chile es mi definición de felicidad.
Las tortillas recién hechas no llegan a la mesa, se acaban en el camino.
El pan de muerto me lo como desde septiembre, no espero a nadie.
La rosca de Reyes siempre me trae el muñequito, y con él la deuda de los tamales de febrero.
Los tamales de febrero los pago yo, porque siempre me sale el niño en la rosca.
El chocolate caliente de la abuelita cura la tristeza, el frío y las malas decisiones.
El agua de horchata del puesto tiene más azúcar que mi infancia.
Las papas de la tiendita con limón y Valentina son mi cena saludable.
Los esquites del parque son la razón por la que salgo a caminar.
El pozole de mi tía es tan bueno que hasta el pariente que nadie invita llega.
Si la pregunta es de amor, la respuesta es un tamal compartido.
Si la pregunta es de familia, la respuesta es ya comiste.
Si la pregunta es de salud, la respuesta es Vaporub y té de manzanilla.
Si la pregunta es de dinero, la respuesta es que todavía no es quincena.
Si la pregunta es de la vida, la respuesta es que todo se arregla con tacos y una siesta.
Mi consejo para la vida es no prestar dinero, no prestar libros y no prestar el cargador.
Mi consejo para la vida es nunca decir ahorita vengo si no piensas volver.
Mi consejo para la vida es llevar siempre una bolsa de mandado, un suéter y paciencia.
Mi consejo para la vida es no discutir con la abuelita, siempre gana.
Mi consejo para la vida es que el último taco siempre se ofrece, aunque nadie lo acepte.
Mi consejo para el amor es que si te invita tacos, es el bueno.
Mi consejo para ahorrar es no ver el celular en el Buen Fin.
Mi consejo para ser feliz es tener un perro, una siesta y un buen taquero.
Mi consejo para la familia es contestar el WhatsApp de tu mamá antes de que llame a la Cruz Roja.
Mi consejo para el tráfico es salir antes, o mejor no salir.
La vida es como el tráfico de Periférico: avanzas poquito y te frenan mucho.
La vida es como una tanda: a veces te toca, a veces te toca esperar.
La vida es como un tamal: lo importante está adentro y a veces sale de dulce cuando querías de rajas.
La vida es corta, pero la fila del banco es eterna.
La felicidad es encontrar dinero en la chamarra del invierno pasado.
La felicidad es que el camión pase justo cuando llegas a la parada.
La felicidad es que tu mamá diga que hay comida y que sí haya comida.
La tristeza es abrir el bote de galletas y encontrar hilos y agujas.
La tristeza es cuando se acaba la batería del celular en el camión.
La tristeza es que te digan que la junta pudo ser un correo, después de la junta.
La adultez es emocionarse por una buena sartén.
La adultez es pagar la luz, el agua y el internet, y quedarse sin ganas de salir.
La adultez es que te duela la espalda por dormir chueco.
La adultez es decir en mis tiempos y que sea verdad.
Ya estoy viejo porque mis primos ya tienen hijos y yo sigo teniendo plantas.
Ya estoy viejo porque me emociona que me regalen calcetines.
Ya estoy viejo porque digo que hace frío y nadie más tiene frío.
Ya estoy viejo porque me duele la rodilla cuando va a llover.
Ya estoy viejo porque me acuesto temprano y lo cuento como logro.
Mis plantas son mis hijos, y ya se me murieron tres.
Mi gato Kernel me despierta a las cinco para que le sirva croquetas, y luego se vuelve a dormir.
Mi gato Kernel tira las cosas de la mesa mirándome a los ojos, como villano de telenovela.
Mi gato Kernel tiene horario de oficina: duerme dieciocho horas y critica las otras seis.
Mi perro Bug le ladra a los gatos, a los coches y a su propio reflejo.
Mi perro Bug se come mis calcetines y luego me ve como si yo tuviera la culpa.
Mi perro Bug es el único que se alegra todos los días de verme llegar.
Las telenovelas me enseñaron que todos tienen un gemelo malvado y un hijo perdido.
En la telenovela de las nueve la protagonista perdió la memoria por tercera vez.
El final de la telenovela fue una boda, como siempre, y mi abuelita lloró como siempre.
Veo series en inglés con subtítulos en español para sentirme culto.
El fin de semana veo una película y me la paso escogiendo cuál ver.
Le voy al Atlas, así que ya sé lo que es sufrir con esperanza.
Le voy a la selección en cada Mundial, y en cada Mundial llegamos al quinto partido en mi imaginación.
El clásico del domingo es más importante que cualquier compromiso familiar.
En la cascarita del sábado jugué de portero y me metieron doce goles, pero con estilo.
Mi equipo de futbol rápido se llama Los Que No Corren, y hacemos honor al nombre.
El karaoke es donde descubro que canto bien solo en la regadera.
En el karaoke canté El Rey de José Alfredo y lloró hasta el mesero.
En la fiesta siempre pido la de Payaso de Rodeo y nadie se resiste.
Bailo cumbia como si nadie me viera, y por eso nadie me saca a bailar.
Mi pasatiempo es ver videos de gente arreglando cosas que yo nunca voy a arreglar.
Mi pasatiempo los domingos es ir al mercado a probar todas las muestras de queso.
Mi pasatiempo es planear viajes que nunca voy a hacer.
Mis vacaciones ideales son en la playa, con un coco y sin señal en el celular.
Mis últimas vacaciones fueron en casa de mi tía en Cuernavaca, todo incluido menos la privacidad.
Fui a Acapulco y me quemé tanto que parecía camarón al mojo de ajo.
Fui a Cancún y gasté en un día lo que gano en un mes.
Fui al Pueblo Mágico y la magia fue que el estacionamiento costaba como hotel.
En el viaje familiar mi papá no quiso parar en ninguna gasolinera hasta que el coche dijo basta.
En los viajes en carretera mi mamá lleva tortas para un regimiento.
En el avión el bebé de enfrente lloró todo el vuelo y yo también por dentro.
Cuando llueve en la ciudad, se inunda todo menos mi cuenta de ahorros.
Cuando hace calor, mi casa se convierte en comal.
Cuando hace frío, me pongo tres suéteres y mi mamá me dice que me ponga otro.
Cuando tiembla, primero corro y luego regreso por el celular.
`;

  // Stop words en español (subconjunto de stopwords-iso/stopwords-es, el mismo origen que usa el repo).
  const STOP = new Set(`a al algo algunas algunos ante antes como con contra cual cuales cuando cuanto de del desde donde dos el ella ellas ellos en entre era eres es esa esas ese eso esos esta estas este esto estos estoy fue ha has hay haces hacer la las le les lo los mas me mi mis mucho muy nada ni no nos o otra otro para pero poco por porque que quien quienes se ser si sin sobre son su sus tambien te tengo ti tu tus un una uno unos usted ustedes y ya yo como cual tienes puedes sabes`.split(" "));

  const plano = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");
  const raiz = (t) => plano(t).slice(0, 5);
  const azar = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const terminaOracion = (w) => /[.!?]$/.test(w);

  // 1. Entrenamiento (step2_alt.py). Cada prefijo guarda los ÍNDICES de la palabra que sigue, no la
  //    palabra: así sabemos en qué parte del texto original vamos y podemos "seguir el hilo".
  const modelo = new Map();
  const palabras = CORPUS.split(/\s+/).filter(Boolean);
  for (let i = 0; i + ORDEN < palabras.length; i++) {
    const prefijo = palabras.slice(i, i + ORDEN).join(" ");
    if (!modelo.has(prefijo)) modelo.set(prefijo, []);
    modelo.get(prefijo).push(i + ORDEN);
  }

  // Oraciones del corpus (índice donde empiezan y raíces que contienen), para elegir con qué abrir.
  const oraciones = [];
  for (let i = 0, ini = 0; i < palabras.length; i++) {
    if (terminaOracion(palabras[i])) {
      const texto = palabras.slice(ini, i + 1).join(" ");
      oraciones.push({ ini, texto, raices: new Set(palabras.slice(ini, i + 1).map(raiz).filter((r) => r.length > 2)) });
      ini = i + 1;
    }
  }
  // Qué tan rara es cada raíz (IDF): "contraseña" pesa más que "deploy", que sale en todos lados.
  const df = new Map();
  oraciones.forEach((o) => o.raices.forEach((r) => df.set(r, (df.get(r) || 0) + 1)));
  const peso = (r) => Math.log(oraciones.length / (df.get(r) || oraciones.length));

  // 2. Disparadores: preguntas cortas o hechas de stop words ("¿quién eres?", "¿eres una IA?")
  //    que el filtro de palabras clave dejaría vacías. Solo eligen CÓMO EMPIEZA la respuesta;
  //    lo demás lo sigue improvisando la cadena.
  const DISPARADORES = [
    [/\b(quien eres|quien es armando|presentate|de donde eres|nombre|llamas|apellidos?|armando|cadenas)\b/, ["Soy Armando Cadenas", "Me llamo Armando", "Con un nombre"]],
    [/\b(ia|ai|gpt|chatgpt|llm|bot|inteligencia|markov|modelo|robot|eres real|humano)\b/, ["Soy ArmandoGPT", "Soy un modelo", "Tengo dos apellidos", "Mi inteligencia es", "Soy más rápido que ChatGPT", "No tengo GPU", "Mi ventana de contexto"]],
    [/\b(novia|novio|pareja|amor|soltero|soltera|casado|casarte|cita|citas|ex|enamorado|enamorarte|ligar|crush)\b/, ["No tengo novia", "Mi última cita", "En la primera cita", "Mi ex", "El amor", "Si me quieres", "Me enamoré", "Mi tía me pregunta"]],
    [/\b(desayunaste|desayuno|desayunas|comiste|cenaste|cena|hambre|tacos?|tamales?|comer|comes)\b/, ["Desayuné", "Comí", "Cené", "Los tacos de", "El taquero", "Al taquero", "Mi comida favorita", "Las tortillas"]],
    [/\b(consejo|consejos|aconsejas|recomiendas|recomendacion)\b/, ["Mi consejo para la vida", "Mi consejo para el amor", "Mi consejo para ser", "Mi consejo para ahorrar", "Mi consejo para la familia", "Mi consejo para el tráfico"]],
    [/\b(dinero|ahorro|ahorras|ahorrar|quincena|renta|deuda|deudas|tarjeta|tanda|pobre|rico|inversion|invertir)\b/, ["La quincena", "Mi cuenta de", "Mi tarjeta de", "Mi inversión", "Ahorro para", "Mi plan de retiro", "La tanda", "Me hice el propósito"]],
    [/\b(dieta|gimnasio|gym|ejercicio|salud|doctor|enfermo|dormir|duermes|siesta|correr|yoga)\b/, ["La dieta empieza", "Mi dieta", "El nutriólogo", "Me metí al gimnasio", "Salgo a correr", "Hago yoga", "Duermo la siesta", "Me levanto a las", "Me acuesto a las"]],
    [/\b(domingo|domingos|sabado|sabados|fin de semana|lunes|viernes en la noche)\b/, ["Los domingos son", "Los lunes deberían", "Los viernes en la noche", "El fin de semana", "Mi pasatiempo los domingos"]],
    [/\b(vida|felicidad|feliz|triste|tristeza|adulto|adultez|viejo|edad|anos tienes)\b/, ["La vida es", "La felicidad es", "La tristeza es", "La adultez es", "Ya estoy viejo"]],
    [/\b(vecino|vecina|vecinos|colonia|barrio)\b/, ["El vecino", "La vecina", "El grupo de WhatsApp de la colonia"]],
    [/\b(vacaciones|viaje|viajar|viajes|playa|cancun|acapulco)\b/, ["Mis vacaciones", "Mis últimas vacaciones", "Fui a", "En el viaje", "En los viajes"]],
    [/\b(fiesta|fiestas|boda|bodas|navidad|posada|posadas|cumpleanos|xv|bautizo|ano nuevo)\b/, ["En la boda", "En las bodas", "En las posadas", "En la posada", "En la cena de", "En mi cumpleaños", "En los XV", "En los bautizos", "En el intercambio"]],
    [/\b(telenovela|telenovelas|series?|pelicula|karaoke|bailar|bailas|cantar|cantas)\b/, ["Las telenovelas", "En la telenovela", "Veo series", "El karaoke", "En el karaoke", "Bailo cumbia", "En la fiesta siempre"]],
    [/\b(gato|gatos|perro|perros|mascota|mascotas|kernel)\b/, ["Mi gato Kernel", "Mi perro Bug", "Mi mascota es"]],
    [/\b(whatsapp|grupo|chat)\b/, ["El grupo de WhatsApp", "En mi familia el grupo"]],
    [/\b(lenguajes?|stack|tecnologias?|programas|framework|python|javascript|typescript|sql|linux|git|css|html|excel|docker)\b/, ["Mi lenguaje favorito", "Mi stack incluye", "Con Python", "Con JavaScript", "Con TypeScript", "Con SQL", "Con Linux", "Con Git", "Con CSS", "Con Docker", "En Excel construí"]],
    [/\b(ahorita|mientras|al rato|cuanto tardas|cuanto tiempo|estimacion|estimas|cuando terminas|cuando entregas)\b/, ["El ahorita es", "Un mientras es", "Según mis cálculos", "Mi jefe me pidió"]],
    [/\b(react|vue|angular|next|tailwind|kubernetes|aws|azure|cloud|php|java|rust|go|bash|wordpress|postgres|mongo|mongodb|redis|figma)\b/, ["Con React", "Con Vue", "Con Angular", "Con Next.js", "Con Tailwind", "Con Kubernetes", "Con AWS", "Con Azure", "Con Google", "Con PHP", "Con Java", "Con Rust", "Con Go", "Con Bash", "Con WordPress", "Con Postgres", "Con MongoDB", "Con Redis", "Con Figma"]],
    [/\b(junta|juntas|reunion|reuniones|daily|scrum|sprint|retro|agile|agil)\b/, ["En la junta", "La junta pudo", "En el daily", "En el sprint", "El scrum master"]],
    [/\b(cliente|clientes|usuario|usuarios)\b/, ["El cliente"]],
    [/\b(junior|aprender a programar|aprendo|empezar a programar|senior)\b/, ["Mi consejo para un junior", "Para aprender", "De senior", "Un senior es", "Tengo más confianza"]],
    [/\b(remoto|home office|casa|zoom|llamada)\b/, ["Trabajo remoto", "El home office", "En la llamada"]],
    [/\b(recruiter|recruiters|reclutador|linkedin|sueldo|salario)\b/, ["Me escribió un", "Los recruiters", "Mi sueldo ideal"]],
    [/\b(hobby|hobbies|tiempo libre|futbol|equipo|musica|mascota|gato|perro|fin de semana)\b/, ["En mi tiempo", "Mi hobby es", "Le voy al", "Veo el futbol", "Mi mascota es", "Mi música para"]],
    [/\b(falla|fallas|error|errores|caido|caida|bug|bugs|dns|logs)\b/, ["Cuando algo falla", "Siempre es el", "Un bug en", "Arreglé el bug", "Mi código es como"]],
    [/\b(review|revision|code review|linter|tests?|pruebas|documentacion|becario)\b/, ["El code review", "En el code review", "El linter y", "Mis tests pasan", "La documentación la", "El becario"]],
    [/\b(centrar|centro un div|centras|div|flexbox|grid)\b/, ["Esa pregunta está", "Centrar un div", "Con CSS centré", "Con CSS aprendí", "Con CSS el"]],
    [/\b(dicho|dichos|refran|refranes|abuelita dice|como dice)\b/, ["Como dice mi abuelita", "Como dice mi tía", "Como dice mi papá"]],
    [/\b(escuela|universidad|carrera|estudiaste|prepa|bootcamp|tesis|tutoriales?)\b/, ["En la escuela", "En la universidad", "En la prepa", "En el bootcamp", "En los tutoriales", "Para aprender"]],
    [/\b(entrevista|entrevistas|prueba tecnica|primer empleo|primer trabajo)\b/, ["En la entrevista", "En la prueba técnica", "En mi primer empleo", "En el primer día"]],
    [/\b(oficina|corporativo|empresa)\b/, ["En la oficina", "En el corporativo"]],
    [/\b(startup|emprender|emprendimiento|inversionista)\b/, ["En la startup", "El inversionista"]],
    [/\b(freelance|freelancer|independiente)\b/, ["Como freelance"]],
    [/\b(jefe|gerente|manager)\b/, ["El jefe", "El gerente"]],
    [/\b(hola|que onda|buenas|buenos dias|que tal|saludos)\b/, ["¡Qué onda! Aquí", "Hola, bienvenido"]],
    [/\b(trabajado|trabajaste|experiencia|chamba|empleos?|cv|curriculum)\b/, ["Trabajé en", "Mi experiencia me enseñó", "Desde 2009 soy"]],
    [/\b(viernes|deploys?|produccion)\b/, ["Hice un deploy", "En la taquería hice", "El menú de la taquería"]],
    [/\b(mama|mami|madre|familia|abuelita|abuela|abuelito|abuelo|tia|tio|papa|padre|primo|prima|hermano|hermana|sobrino|sobrina)\b/, ["Mi mamá dice", "Mi mamá piensa", "Mi mamá me", "Mi mamá guarda", "Mi papá", "Mi abuelita", "Mi abuelito", "Mi tío", "Mi tía", "Mi primo", "Mi hermano", "Mi sobrino", "En mi familia"]],
    [/\b(contrasena|password|seguridad|hackear)\b/, ["Mi contraseña es", "La contraseña del"]],
    [/\b(debilidad|defecto|fortaleza|entrevista)\b/, ["En la entrevista", "Mi mayor fortaleza"]],
    [/\b(contratar|contratarte|contrato|disponible|cobras|tarifa|precio|cuesta)\b/, ["Si me contratas", "Mi tarifa es", "Estoy disponible para", "Para contratarme escríbeme"]],
  ];
  const textoPlano = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ\s]/g, " ").replace(/\s+/g, " ");

  const prefijoDeOracion = (o) => palabras.slice(o.ini, o.ini + ORDEN).join(" ");
  const prefijoAzar = () => prefijoDeOracion(azar(oraciones));

  const palabrasClave = (pregunta) =>
    [...new Set(pregunta.split(/\s+/).map(plano).filter((w) => w.length > 2 && !STOP.has(w)))];

  // Elige la oración de arranque: disparador si aplica; si no, la que más palabras clave comparte
  // con la pregunta, pesadas por rareza (de entre las mejores, una al azar para no repetirse).
  const elegirInicio = (pregunta) => {
    const q = " " + textoPlano(pregunta) + " ";
    for (const [re, inicios] of DISPARADORES) {
      if (re.test(q)) {
        const candidatas = oraciones.filter((o) => inicios.some((i) => o.texto.startsWith(i)));
        // si alguna candidata comparte palabra con la pregunta ("¿sabes Docker?" -> "Con Docker…"), gana
        // aquí también cuentan palabras cortas ("AWS", "Go", "PHP"), que el filtro general descarta
        const r = pregunta.split(/\s+/).map(plano).filter((w) => w.length > 1 && !STOP.has(w));
        const directas = candidatas.filter((o) => o.texto.split(/\s+/).some((x) => r.some((w) => plano(x) === w || (w.length > 3 && raiz(x) === w.slice(0, 5)))));
        if (directas.length) return azar(directas);
        if (candidatas.length) return azar(candidatas);
      }
    }
    const raices = palabrasClave(pregunta).map((w) => w.slice(0, 5));
    if (!raices.length) return null;
    const puntuadas = oraciones.map((o) => ({ o, p: raices.reduce((s, r) => s + (o.raices.has(r) ? peso(r) : 0), 0) }));
    const max = Math.max(...puntuadas.map((x) => x.p));
    if (max <= 0) return null;
    return azar(puntuadas.filter((x) => x.p >= max * 0.75)).o;
  };

  // 3. generate_comment, ahora como STREAM: un generador que entrega palabra por palabra en cuanto
  //    la decide, igual que un modelo entrega tokens. "Temperatura": en la primera oración casi
  //    siempre seguimos el texto original (FIDELIDAD alta, para que conteste algo con sentido); en
  //    la segunda la cadena se suelta y mezcla frases, que es donde sale lo chistoso.
  const FIDELIDAD = [0.93, 0.45];
  const RESPALDO = ["No entendí la", "Esa pregunta está", "Me preguntaste algo", "Buena pregunta, déjame"];

  function* generarStream(pregunta, maxOraciones = 2) {
    const raices = new Set(palabrasClave(pregunta).map((w) => w.slice(0, 5)));
    const inicio = elegirInicio(pregunta) || azar(oraciones.filter((o) => RESPALDO.some((r) => o.texto.startsWith(r))));
    const salida = palabras.slice(inicio.ini, inicio.ini + ORDEN);
    yield* salida;
    let pos = inicio.ini + ORDEN - 1;
    let cuenta = 0;
    // ¿repetiría esta palabra 4 palabras seguidas que ya salieron? (así se evitan los ciclos sin
    // tener que borrar nada de lo que ya se mandó)
    const repite = (j) => {
      if (salida.length < 6) return false;
      const cola = [...salida.slice(-3), palabras[j]].join(" ");
      return (" " + salida.join(" ") + " ").includes(" " + cola + " ");
    };
    for (let i = 0; i < 45 && cuenta < maxOraciones; i++) {
      const opciones = modelo.get(salida.slice(-ORDEN).join(" "));
      if (!opciones) {
        const o = azar(oraciones);
        const arranque = palabras.slice(o.ini, o.ini + ORDEN);
        salida.push(...arranque);
        yield* arranque;
        pos = o.ini + ORDEN - 1;
        continue;
      }
      const libres = opciones.filter((j) => !repite(j));
      if (!libres.length) { salida.push("etcétera, etcétera."); yield "etcétera, etcétera."; cuenta++; continue; }
      let idx;
      if (libres.includes(pos + 1) && Math.random() < FIDELIDAD[Math.min(cuenta, FIDELIDAD.length - 1)]) {
        idx = pos + 1; // seguir el hilo original
      } else {
        const aTema = libres.filter((j) => raices.has(raiz(palabras[j])));
        idx = azar(aTema.length ? aTema : libres);
      }
      pos = idx;
      salida.push(palabras[idx]);
      yield palabras[idx];
      if (terminaOracion(palabras[idx])) cuenta++;
    }
    if (!terminaOracion(salida.at(-1))) yield "…";
  }

  const unir = (tokens) => tokens.reduce((t, p) => (p === "…" || !t ? t + p : t + " " + p), "");
  const generar = (pregunta, maxOraciones = 2) => unir([...generarStream(pregunta, maxOraciones)]);

  // 4. Llamadas a funciones. Antes de improvisar, ArmandoGPT revisa si la pregunta pide un dato que
  //    puede calcular de verdad (la hora, cuánto falta para la quincena, una cuenta...). Si sí, "llama"
  //    a la función, enseña la llamada y el resultado, y luego contesta con el dato más una oración
  //    improvisada sobre el tema. Todo corre en el navegador: ninguna función sale a internet.
  const CARTAS = [
    ["01", "El Herrero", "Golpe a golpe y eslabón por eslabón, arma cadenas hasta en la conversación."],
    ["02", "El Soporte", "¿Ya lo apagaste y lo prendiste? Entonces todavía no me llamaste."],
    ["03", "El Taco", "Deploy en viernes y con salsa verde: el que hace rollback nunca pierde."],
    ["04", "La Hoja", "El que con Excel se mete, con BUSCARV se compromete."],
    ["05", "El Tamal", "Becario de hoja y de maíz: cobraba en pizza y era feliz."],
    ["06", "El Ratón", "Ratón veloz de bolita trabada: la máquina 7 siempre está ocupada."],
    ["07", "La Etiqueta", "Abre y cierra, no la riegues: la etiqueta que no cierras es la que te persigue."],
    ["08", "La Cascada", "Cae y cae sin parar, y el div sigue sin centrar."],
    ["09", "La Llave", "Abre una llave y luego otra más, y undefined te sale por detrás."],
    ["10", "El Catrín", "El JavaScript de traje y corbata, que a cada any le da una regañada."],
    ["11", "La Víbora", "La víbora, la víbora de la mar, con cuatro espacios la vas a indentar."],
    ["12", "La Tabla", "SELECT de todo y sin WHERE: que el DBA no se entere."],
    ["13", "El Árbol", "Rama por rama crece el árbol, y el merge del viernes es puro relajo."],
    ["14", "La Ballena", "En mi máquina sí jalaba, y la ballena se la llevaba."],
    ["15", "El Pingüino", "Frío por fuera, terminal por dentro: el pingüino nunca pierde el centro."],
    ["16", "El Robot", "Cada push lo despierta, y en rojo te deja la puerta."],
    ["17", "El Hexágono", "node_modules pesa más que un camión, y le falta una dependencia al montón."],
    ["18", "El Gallo", "El que le cantó a San Pedro ahora canta con cron cada cuarto de hora."],
    ["19", "El Faro", "Alumbra al barco perdido y te dice que tu imagen pesa un kilo."],
    ["20", "El BUSCARV", "Busca y busca sin cansarse, y #N/A te va a regresar."],
    ["21", "La Cinta", "Cinta de aislar en producción: no es deuda técnica, es tradición."],
    ["22", "La Olla", "Con canela y piloncillo, compila hasta el código más sencillo."],
  ];
  const TACOS = [
    ["pastor", "con piña, cebolla, cilantro y salsa roja"], ["suadero", "con salsa verde y mucho limón"],
    ["tripa", "bien dorada, para valientes"], ["campechano", "porque no hay que escoger en la vida"],
    ["canasta", "de chicharrón prensado, tres por si acaso"], ["carnitas", "de maciza con un poquito de cuerito"],
    ["barbacoa", "con consomé, el domingo temprano"], ["bistec", "con queso, o sea una gringa en negación"],
    ["cochinita pibil", "con cebolla morada y habanero"], ["guisado", "de chicharrón en salsa verde con arroz"],
  ];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const EVENTOS = [
    [/navidad/, "Navidad", 12, 25, "Ya ve apartando los tamales y la paciencia para los tíos."],
    [/ano nuevo|fin de ano/, "Año Nuevo", 1, 1, "Ve comprando las uvas y la maleta para darle la vuelta a la cuadra."],
    [/grito|15 de septiembre|independencia/, "el Grito", 9, 15, "Ve calentando la garganta y el pozole."],
    [/16 de septiembre|desfile/, "el 16 de septiembre", 9, 16, "Día de desfile, pozole y siesta patria."],
    [/muertos/, "Día de Muertos", 11, 2, "Ve pensando qué le pones al altar, y escóndele la cerveza a tu tío."],
    [/madres|dia de la madre|10 de mayo/, "el Día de las Madres", 5, 10, "Ve juntando para el mariachi, o mínimo para las flores."],
    [/del padre/, "el Día del Padre", 6, 21, "Ve comprando la corbata que va a usar para amarrar la puerta."],
    [/del nino/, "el Día del Niño", 4, 30, "Ve escondiendo los dulces."],
    [/valentin|amor y la amistad/, "San Valentín", 2, 14, "Ve preparando el corazón, o el Netflix."],
    [/reyes|rosca/, "el Día de Reyes", 1, 6, "Y que no te toque el muñequito."],
    [/candelaria|tamales de febrero/, "la Candelaria", 2, 2, "Al que le tocó el muñequito, que vaya juntando para los tamales."],
    [/cumpleanos de armando|tu cumpleanos/, "mi cumpleaños", 3, 23, "Se aceptan tamales de rajas como regalo."],
  ];
  const fecha0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const diasEntre = (a, b) => Math.round((fecha0(b) - fecha0(a)) / 86400000);
  const fechaCorta = (d) => `${d.getDate()} de ${MESES[d.getMonth()]}`;
  const proximo = (mes, dia, hoy) => {
    let d = new Date(hoy.getFullYear(), mes - 1, dia);
    if (fecha0(d) < fecha0(hoy)) d = new Date(hoy.getFullYear() + 1, mes - 1, dia);
    return d;
  };
  const numero = (t) => {
    const m = t.replace(/(\d),(\d{3})/g, "$1$2").match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  };
  const redondo = (n) => Math.round(n * 100) / 100;

  // Calculadora con un parser pequeño (nada de eval): + - * / y paréntesis.
  const calcular = (expr) => {
    const t = expr.match(/\d+(?:\.\d+)?|[-+*/()]/g) || [];
    let i = 0;
    const factor = () => {
      const x = t[i++];
      if (x === "(") { const v = suma(); i++; return v; }
      if (x === "-") return -factor();
      const n = parseFloat(x);
      if (Number.isNaN(n)) throw new Error("expresión");
      return n;
    };
    const producto = () => {
      let v = factor();
      while (t[i] === "*" || t[i] === "/") { const op = t[i++]; const d = factor(); v = op === "*" ? v * d : v / d; }
      return v;
    };
    const suma = () => {
      let v = producto();
      while (t[i] === "+" || t[i] === "-") { const op = t[i++]; const d = producto(); v = op === "+" ? v + d : v - d; }
      return v;
    };
    const v = suma();
    if (i !== t.length) throw new Error("expresión");
    return v;
  };

  const DICCIONARIO = {
    chido: "algo muy bueno. Ejemplo: el pozole de mi tía está bien chido.",
    neta: "la verdad. Si alguien dice neta, va en serio; si dice neta neta, ya es juramento.",
    ahorita: "unidad de tiempo entre cinco minutos y tres días hábiles.",
    "al rato": "más tarde que ahorita, más pronto que nunca.",
    mientras: "lo que dura algo que no sabes cuánto dura.",
    orale: "sirve para todo: sorpresa, acuerdo, ánimo o pleito. Depende del tono.",
    aguas: "cuidado. Grito oficial antes de que algo se caiga.",
    fresa: "persona que dice que nunca ha comido en un puesto de la calle.",
    chamba: "trabajo. La chamba dignifica, sobre todo en quincena.",
    chela: "cerveza. Se pide de una en una y se cuenta de seis en seis.",
    padre: "algo muy bueno. Si es muy padre, es mejor que chido.",
    gacho: "algo malo o feo, como que se acabe la batería en el camión.",
    chafa: "de mala calidad, como el cargador del tianguis.",
    codo: "persona que no comparte ni el último taco.",
    cuate: "amigo. Si es tu cuate, le prestas el cargador.",
    chamaco: "niño. Todos lo fuimos y todos rompimos algo.",
    apapachar: "abrazar con cariño, como abuelita después de un mal día.",
    fodongo: "que se queda en pijama todo el sábado. Estilo de vida, no defecto.",
    godin: "oficinista que come en tupper a las dos en punto.",
    cruda: "lo que pasa al día siguiente de la pachanga.",
    pachanga: "fiesta. Si hay pachanga, hay tío bailando solo.",
    chilango: "persona de la Ciudad de México que llega tarde por el tráfico.",
    mande: "forma educada de decir qué. Cortesía de mamá.",
    "ni modo": "aceptar lo inevitable, como el lunes.",
    chale: "expresión de decepción. Se acabaron los tamales: chale.",
    nel: "no, pero con estilo.",
    simon: "sí, pero con estilo.",
    cotorrear: "platicar por horas sin decir nada importante.",
    chisme: "información que viaja más rápido que la fibra óptica.",
  };

  // "¿tacos o pizza?" -> ["tacos", "pizza"]; null si la pregunta no trae dos opciones cortas.
  const opcionesDe = (q) => {
    const limpia = q.replace(/[?,.]/g, " ").replace(/\b(que prefieres|cual prefieres|prefieres|que es mejor|cual es mejor|cual escojo|que escojo|escoge|elige|mejor)\b/g, " ").replace(/\s+/g, " ").trim();
    const m = limpia.match(/(?:^|\s)([a-z0-9ñ]+(?: [a-z0-9ñ]+)?) o ([a-z0-9ñ]+(?: [a-z0-9ñ]+)?)$/);
    return m && m[1] !== m[2] ? [m[1], m[2]] : null;
  };

  const FUNCIONES = [
    {
      nombre: "que_sabes_hacer",
      estado: "leyendo mi propio manual, por primera vez…",
      descripcion: "Lista las funciones que ArmandoGPT sabe llamar.",
      aplica: (q) => /(que sabes hacer|que puedes hacer|que mas sabes|tus funciones|herramientas|comandos)/.test(q),
      ejecutar: () => ({
        args: {},
        resultado: { funciones: FUNCIONES.length - 1 },
        texto: "Sé hacer cosas de verdad, con datos reales: te digo la hora, la fecha, cuánto falta para la quincena, para Navidad o para el viernes, convierto pesos a tamales y minutos a ahoritas, hago cuentas, canto cartas de la lotería, echo volados, tiro dados, te recomiendo tacos, te leo el horóscopo, te doy el pronóstico según mi mamá, te invento nombre de luchador, te armo excusas, te explico palabras mexicanas, te doy tu fortuna y decido por ti cuando no puedes escoger. Todo lo demás lo invento con mucha seguridad.",
        tema: "inteligencia artificial modelo",
      }),
    },
    {
      nombre: "consultar_hora",
      estado: "viendo el reloj de la cocina, el que va cinco minutos adelantado…",
      descripcion: "La hora actual en el reloj de tu dispositivo.",
      aplica: (q) => /\b(que hora|hora es|horas son)\b/.test(q),
      ejecutar: () => {
        const d = new Date();
        const hora = d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
        return { args: {}, resultado: { hora }, texto: `Son las ${hora}${hora.endsWith(".") ? "" : "."} En hora mexicana eso es ahorita, más o menos.`, tema: "ahorita tiempo" };
      },
    },
    {
      nombre: "consultar_fecha",
      estado: "revisando el calendario de la carnicería…",
      descripcion: "La fecha de hoy.",
      aplica: (q) => /\b(que dia es|que fecha|fecha de hoy|dia es hoy)\b/.test(q),
      ejecutar: () => {
        const d = new Date();
        const fecha = d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
        const extra = d.getDay() === 5 ? " Es viernes: nada de deploys." : d.getDay() === 1 ? " Es lunes: ánimo, ya mero es viernes." : "";
        return { args: {}, resultado: { fecha }, texto: `Hoy es ${fecha}.${extra}`, tema: "domingo lunes viernes" };
      },
    },
    {
      nombre: "dias_para_quincena",
      estado: "preguntándole a Recursos Humanos… no contestan… contando con los dedos…",
      descripcion: "Cuántos días faltan para la próxima quincena (día 15 o último día del mes).",
      aplica: (q) => /quincena/.test(q) && /(cuanto|cuando|falta|dias|llega)/.test(q),
      ejecutar: () => {
        const hoy = new Date();
        const fin = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0);
        const q = hoy.getDate() <= 15 ? new Date(hoy.getFullYear(), hoy.getMonth(), 15) : fin;
        const dias = diasEntre(hoy, q);
        const texto = dias === 0 ? "¡Hoy es quincena! Corre a pagar la tanda antes de que se te acabe." : `Faltan ${dias} ${dias === 1 ? "día" : "días"} para la quincena, el ${fechaCorta(q)}. Aguanta, ya casi.`;
        return { args: {}, resultado: { dias, fecha: fechaCorta(q) }, texto, tema: "quincena dinero ahorro" };
      },
    },
    {
      nombre: "dias_para",
      estado: "contando hojas del calendario de la tortillería…",
      descripcion: "Cuántos días faltan para una fecha importante: Navidad, Año Nuevo, el Grito, Día de Muertos, el viernes...",
      aplica: (q) => /(cuanto falta|cuantos dias|falta para|faltan para|cuando es)/.test(q) && (EVENTOS.some(([re]) => re.test(q)) || /viernes/.test(q)),
      ejecutar: (q) => {
        const hoy = new Date();
        if (/viernes/.test(q) && !EVENTOS.some(([re]) => re.test(q))) {
          const dias = (5 - hoy.getDay() + 7) % 7;
          return { args: { evento: "viernes" }, resultado: { dias }, texto: dias === 0 ? "¡Hoy es viernes! Y no, no se hace deploy." : `Faltan ${dias} ${dias === 1 ? "día" : "días"} para el viernes. Ve guardando energía para los tacos.`, tema: "viernes deploy tacos" };
        }
        const [, nombre, mes, dia, cierre] = EVENTOS.find(([re]) => re.test(q));
        const d = proximo(mes, dia, hoy);
        const dias = diasEntre(hoy, d);
        const texto = dias === 0 ? `¡Hoy es ${nombre}! ${cierre}` : `Faltan ${dias} ${dias === 1 ? "día" : "días"} para ${nombre}, el ${fechaCorta(d)}. ${cierre}`;
        return { args: { evento: nombre }, resultado: { dias, fecha: fechaCorta(d) }, texto, tema: "navidad posada fiesta familia" };
      },
    },
    {
      nombre: "pesos_a_tamales",
      estado: "cotizando con la señora de los tamales de la esquina…",
      descripcion: "Convierte pesos a tamales (a 25 pesos el tamal y 22 el atole).",
      aplica: (q) => /\d/.test(q) && /(pesos|varos|baros|\$|mxn)/.test(q),
      ejecutar: (q) => {
        const pesos = numero(q);
        const tamales = Math.floor(pesos / 25);
        const conAtole = Math.floor(pesos / 47);
        return { args: { pesos }, resultado: { tamales, con_atole: conAtole }, texto: `${pesos} pesos alcanzan para ${tamales} ${tamales === 1 ? "tamal" : "tamales"} de rajas, o ${conAtole} si cada uno lleva su atole.`, tema: "tamales comida dinero" };
      },
    },
    {
      nombre: "minutos_a_ahoritas",
      estado: "convirtiendo con la tabla oficial de mi mamá…",
      descripcion: "Convierte un tiempo a ahoritas (1 ahorita = 37 minutos, medido en la familia).",
      aplica: (q) => /ahorita/.test(q) && /\d/.test(q) && /(minuto|hora|dia|semana)/.test(q),
      ejecutar: (q) => {
        const n = numero(q);
        const min = /semana/.test(q) ? n * 10080 : /dia/.test(q) ? n * 1440 : /hora/.test(q) ? n * 60 : n;
        const ahoritas = redondo(min / 37);
        return { args: { minutos: min }, resultado: { ahoritas }, texto: `${min} minutos son ${ahoritas} ahoritas. Si te dicen al rato, multiplícalo por tres.`, tema: "ahorita mientras al rato" };
      },
    },
    {
      nombre: "calcular",
      estado: "sacando la calculadora del Oxxo…",
      descripcion: "Hace cuentas: suma, resta, multiplicación y división.",
      aplica: (q) => /\d\s*\)?\s*([-+*/x×÷]|mas|menos|por|entre)\s*\(?\s*\d/.test(q),
      ejecutar: (q) => {
        const expr = q.replace(/(\d),(\d{3})/g, "$1$2").replace(/\bmas\b/g, "+").replace(/\bmenos\b/g, "-").replace(/\bpor\b/g, "*").replace(/\bentre\b/g, "/")
          .replace(/(\d)\s*[x×]\s*(\d)/g, "$1*$2").replace(/÷/g, "/").replace(/[^\d.+\-*/()]/g, " ");
        let valor;
        try { valor = calcular(expr); } catch { valor = null; }
        const limpia = (expr.match(/\d+(?:\.\d+)?|[-+*/()]/g) || []).join(" ");
        if (valor === null) return { args: { expresion: limpia }, resultado: { error: "no le entendí" }, texto: "Esa cuenta no me salió. Ni con BUSCARV.", tema: "excel" };
        if (!Number.isFinite(valor)) return { args: { expresion: limpia }, resultado: { valor: "infinito" }, texto: "Dividir entre cero da infinito, como la fila del banco.", tema: "fila banco" };
        return { args: { expresion: limpia }, resultado: { valor: redondo(valor) }, texto: `${limpia} = ${redondo(valor)}. Te lo hice sin Excel, para que veas.`, tema: "excel buscarv" };
      },
    },
    {
      nombre: "cantar_carta",
      estado: "barajando con las manos de mi abuelita…",
      descripcion: "Canta una carta de la lotería de Armando, con su verso.",
      aplica: (q) => /(canta|cantame|saca|sacame|dame) (una )?carta|\bloteria\b/.test(q),
      ejecutar: () => {
        const [num, nombre, verso] = azar(CARTAS);
        return { args: {}, resultado: { carta: num, nombre }, texto: `¡Corre y se va! Carta ${num}, ${nombre}: ${verso}`, tema: "loteria fiesta" };
      },
    },
    {
      nombre: "lanzar_moneda",
      estado: "buscando una moneda entre los cojines del sillón…",
      descripcion: "Echa un volado: águila o sol.",
      aplica: (q) => /(aguila o sol|volado|lanza una moneda|tira una moneda)/.test(q),
      ejecutar: () => {
        const cara = Math.random() < 0.5 ? "águila" : "sol";
        return { args: {}, resultado: { cayo: cara }, texto: `Cayó ${cara}. Lo que sea que hayas apostado, no se lo digas a tu mamá.`, tema: "mama dinero" };
      },
    },
    {
      nombre: "tirar_dado",
      estado: "pidiéndole el dado del parqués a mi abuelito…",
      descripcion: "Tira un dado de seis caras.",
      aplica: (q) => /\b(tira|tirame|lanza|lanzame|avienta|echa)\b.*\bdados?\b|\bun dado\b|\bel dado\b/.test(q),
      ejecutar: () => {
        const n = 1 + Math.floor(Math.random() * 6);
        return { args: { caras: 6 }, resultado: { numero: n }, texto: `Salió ${n}. ${n === 6 ? "Hoy es tu día, ve por unos tacos." : n === 1 ? "Mejor quédate en casa." : "Ni bien ni mal, como el Atlas."}`, tema: "futbol atlas" };
      },
    },
    {
      nombre: "recomendar_taco",
      estado: "preguntándole al taquero, que sabe más que yo…",
      descripcion: "Recomienda un taco con todo y salsa.",
      aplica: (q) => /\btacos?\b/.test(q) && /(mejor|mejores|favorit|rico|ricos|buen|recomien|sugier|cual|que taco|que tacos|de que|pido|pedir|gusta)/.test(q),
      ejecutar: (q) => {
        const [tipo, como] = azar(TACOS);
        const propio = /(tu taco|tus tacos|favorit|te gusta|te gustan)/.test(q);
        const texto = propio
          ? `Mi favorito hoy es el de ${tipo}, ${como}. Mañana puede ser otro, el corazón es libre.`
          : `El mejor es el de ${tipo}, ${como}. Y si te sobra hambre, otro igual.`;
        return { args: { para: propio ? "mí" : "ti" }, resultado: { taco: tipo }, texto, tema: "tacos taquero comida" };
      },
    },
    {
      nombre: "pronostico_de_mi_mama",
      estado: "asomándome por la ventana como mi mamá…",
      descripcion: "El pronóstico del clima según la temporada del año (y según mi mamá).",
      aplica: (q) => /(clima|va a llover|llovera|hace frio|hace calor|temperatura|pronostico)/.test(q),
      ejecutar: () => {
        const m = new Date().getMonth();
        const [pronostico, cierre] =
          m === 11 || m <= 1 ? ["frío de tres suéteres", "Ponte el que te pase tu mamá, aunque sea de rombos."]
          : m <= 4 ? ["calor de comal", "Toma agua, aunque tu mamá diga que el agua fría da gripa."]
          : m <= 9 ? ["lluvia a las cinco en punto, justo a la hora de la salida", "Lleva paraguas, o una bolsa del súper en la cabeza."]
          : ["frío en la mañana, calor al mediodía y frío en la noche: las cuatro estaciones en un día", "Vístete de cebolla, por capas."];
        return { args: { mes: MESES[m] }, resultado: { pronostico, recomendacion: "llévate un suéter" }, texto: `Pronóstico para ${MESES[m]}: ${pronostico}. ${cierre} Y llévate un suéter.`, tema: "mama suéter frio lluvia" };
      },
    },
    {
      nombre: "leer_horoscopo",
      estado: "consultando las estrellas y el periódico de mi abuelita…",
      descripcion: "Tu horóscopo del día. Es el mismo todo el día para cada signo, como los de verdad.",
      aplica: (q) => /(horoscopo|mi signo|aries|tauro|geminis|cancer|\bleo\b|virgo|libra|escorpion|sagitario|capricornio|acuario|piscis)/.test(q),
      ejecutar: (q) => {
        const SIGNOS = ["aries", "tauro", "geminis", "cancer", "leo", "virgo", "libra", "escorpion", "sagitario", "capricornio", "acuario", "piscis"];
        const PREDICCIONES = [
          "Hoy Mercurio está retrógrado y tu Wi-Fi también.",
          "Una persona del pasado te va a escribir: es tu tía, pidiendo la contraseña de Netflix.",
          "Te espera un viaje largo: el camión de las seis de la mañana.",
          "El amor toca a tu puerta, pero es el señor del gas.",
          "Hoy encontrarás dinero en una chamarra vieja: veinte pesos y un chicle.",
          "Evita los deploys y las discusiones con tu mamá.",
          "Tu número de la suerte es el día de la quincena.",
          "Alguien te va a invitar a una tanda. Corre.",
          "Los astros dicen que hoy sí hay tamales.",
          "Cuidado con las juntas que pudieron ser un correo.",
          "Tu color de la suerte es el verde de la salsa.",
          "Hoy no es buen día para cortarte el pelo tú solo.",
          "Un desconocido te va a sonreír en el metro. Revisa tu cartera.",
          "La energía del universo te pide una siesta. Hazle caso.",
        ];
        const signo = SIGNOS.find((s) => new RegExp(`\\b${s}\\b`).test(q)) || "el tuyo";
        const hoy = new Date();
        const semilla = [...(signo + hoy.toDateString())].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
        const prediccion = PREDICCIONES[semilla % PREDICCIONES.length];
        return { args: { signo }, resultado: { prediccion }, texto: `Horóscopo de hoy para ${signo === "el tuyo" ? "tu signo" : signo}: ${prediccion}`, tema: "suerte vida felicidad" };
      },
    },
    {
      nombre: "nombre_de_luchador",
      estado: "buscando máscara en el cajón de los calcetines…",
      descripcion: "Te inventa un nombre de luchador.",
      aplica: (q) => /(luchador|lucha libre|apodo|ponme un nombre|mi nombre de)/.test(q),
      ejecutar: () => {
        const A = ["El Tlacuache", "La Tormenta", "El Hijo", "El Rayo", "El Fantasma", "La Amenaza", "El Huracán", "El Coyote", "Doctor Tamal", "La Furia"];
        const B = ["de la Quincena", "del Wi-Fi", "de los Tamales", "del Módem", "del Bajío", "de la Fila del Banco", "del Tianguis", "de la Posada", "del Comal", "del Grupo de WhatsApp"];
        const nombre = `${azar(A)} ${azar(B)}`;
        return { args: {}, resultado: { nombre }, texto: `Desde hoy eres ${nombre}. Tu llave especial es la tanda voladora y tu debilidad son los tamales de rajas.`, tema: "luchador fiesta familia" };
      },
    },
    {
      nombre: "generar_excusa",
      estado: "consultando el manual de excusas de mi primo…",
      descripcion: "Te arma una excusa para no ir a donde no quieres ir.",
      aplica: (q) => /(excusa|pretexto|no quiero ir|como me salgo|como falto|para faltar)/.test(q),
      ejecutar: () => {
        const A = ["No puedo ir porque", "Perdón, no llego porque", "Hoy no voy a poder porque"];
        const B = ["se me cayó el Wi-Fi", "mi tía me pidió que le arreglara la impresora", "el gallo del vecino no me dejó dormir", "pasó el señor de los tamales y no pude dejarlo ir", "mi gato se sentó en el teclado y mandó mi renuncia", "se fue la luz en toda la colonia", "tengo cita en el SAT", "me tocó cuidar la tanda", "mi mamá dice que va a llover"];
        const C = ["y además está lloviendo.", "pero llego ahorita.", "y mi mamá dice que no salga.", "te lo juro por mi abuelita.", "pero te mando un sticker."];
        const excusa = `${azar(A)} ${azar(B)}, ${azar(C)}`;
        return { args: {}, resultado: { excusa }, texto: `Mándales esto: "${excusa}" Funciona nueve de cada diez veces, la décima es con tu mamá.`, tema: "excusa junta mama" };
      },
    },
    {
      nombre: "diccionario_mexicano",
      estado: "abriendo el diccionario de la Real Academia de la Colonia…",
      descripcion: "Te explica una palabra mexicana: chido, neta, godín, chamba...",
      aplica: (q) => /(que significa|que quiere decir|que es|definicion de)\s+(un |una |el |la |lo )?[a-zñ]/.test(q) && Object.keys(DICCIONARIO).some((p) => new RegExp(`\\b${p}\\b`).test(q)),
      ejecutar: (q) => {
        const palabra = Object.keys(DICCIONARIO).find((p) => new RegExp(`\\b${p}\\b`).test(q));
        return { args: { palabra }, resultado: { definicion: DICCIONARIO[palabra] }, texto: `${({ godin: "Godín", orale: "Órale", simon: "Simón" })[palabra] || palabra[0].toUpperCase() + palabra.slice(1)}: ${DICCIONARIO[palabra]}`, tema: "como dice mi abuelita" };
      },
    },
    {
      nombre: "galleta_de_la_fortuna",
      estado: "rompiendo una galleta que sobró de la comida china…",
      descripcion: "Te da tu fortuna del momento.",
      aplica: (q) => /(fortuna|mi suerte|que me depara|que me espera|mi futuro|predice)/.test(q),
      ejecutar: () => {
        const FORTUNAS = [
          "El que espera la quincena, desespera. El que espera el aguinaldo, se lo gasta.",
          "Pronto vas a recibir una gran noticia: ya hay tamales.",
          "Tu paciencia será recompensada, menos en la fila del banco.",
          "Una decisión importante se acerca: pastor o suadero. Escoge con el corazón.",
          "Alguien piensa en ti ahorita. Es tu mamá, y quiere saber si ya comiste.",
          "Este año vas a ahorrar. Mentira, pero se vale soñar.",
          "La suerte te sonríe, pero tiene salsa en los dientes.",
        ];
        const fortuna = azar(FORTUNAS);
        return { args: {}, resultado: { fortuna }, texto: `Tu fortuna dice: ${fortuna}`, tema: "vida felicidad suerte" };
      },
    },
    {
      nombre: "decidir_por_ti",
      estado: "echando un volado mental…",
      descripcion: "Escoge por ti entre dos opciones (¿tacos o pizza?).",
      aplica: (q) => opcionesDe(q) !== null,
      ejecutar: (q) => {
        const [a, b] = opcionesDe(q);
        const elegida = Math.random() < 0.5 ? a : b;
        const RAZONES = ["porque así lo dice mi abuelita", "porque lo otro no combina con tamales", "porque lo decidí con un volado y no te voy a decir cuántos eché", "porque mi mamá dijo", "por pura fe", "porque hoy es día de arriesgarse", "porque el horóscopo lo recomienda"];
        return { args: { opciones: [a, b] }, resultado: { elegida }, texto: `Sin duda, ${elegida}, ${azar(RAZONES)}. Si te sale mal, la culpa es del otro.`, tema: "consejo vida decision" };
      },
    },
  ];

  // Como textoPlano, pero conserva los signos que las funciones necesitan (+ - * / ( ) . , $).
  const textoFuncion = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ\s+\-*/×÷().,$]/g, " ").replace(/\s+/g, " ");
  const elegirFuncion = (pregunta) => {
    const q = textoFuncion(pregunta);
    return FUNCIONES.find((f) => f.aplica(q));
  };

  // Respuesta completa como stream: primero el evento de la llamada (si hay), luego los tokens.
  function* responderStream(pregunta) {
    const f = elegirFuncion(pregunta);
    if (f) {
      const r = f.ejecutar(textoFuncion(pregunta));
      yield { tipo: "funcion", nombre: f.nombre, estado: f.estado, args: r.args, resultado: r.resultado };
      for (const p of r.texto.split(" ")) yield { tipo: "token", texto: p };
      yield { tipo: "token", texto: "\n" };
      for (const p of generarStream(r.tema, 1)) yield { tipo: "token", texto: p };
      return;
    }
    for (const p of generarStream(pregunta)) yield { tipo: "token", texto: p };
  }

  // Para curiosos con la consola abierta.
  window.ArmandoGPT = {
    funciones: FUNCIONES.map(({ nombre, descripcion }) => ({ nombre, descripcion })),
    stream: responderStream,
    preguntar: (pregunta) => {
      let llamada = null; const tokens = [];
      for (const ev of responderStream(pregunta)) { if (ev.tipo === "funcion") llamada = ev; else tokens.push(ev.texto); }
      return { llamada, texto: unir(tokens.filter((t) => t !== "\n")) };
    },
  };

  // ---------- Interfaz ----------
  const SUGERENCIAS = ["¿Quién eres?", "¿Qué sabes hacer?", "¿Tienes novia?", "¿Cuánto falta para la quincena?", "¿Cómo es tu mamá?", "¿Tacos o pizza?", "Dame una excusa para no ir a la junta", "¿Qué dice mi horóscopo?", "¿Me das un consejo?"];

  const PENSANDO = ["pensando…", "calentando el comal…", "consultando a mi tía…", "buscando con BUSCARV…", "reiniciando el módem…", "preguntándole al gallo…", "barajando las cartas…"];
  const ESTADISTICAS = ["0 tokens · 0 GPUs · 1 tamal", "latencia: un ahorita", "costo: $0.00 y un café de olla", "confianza: 12 % (con fe, 98 %)", "modelo: Armando-2, entrenado en el Bajío", "0 alucinaciones (que yo sepa)"];

  const nodo = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  const boton = nodo("button", "pill chat-fab");
  boton.innerHTML = '<span class="dot" aria-hidden="true"></span><span class="fab-largo">Pregúntale a ArmandoGPT</span><span class="fab-corto" aria-hidden="true">IA</span>';
  boton.setAttribute("aria-label", "Pregúntale a ArmandoGPT");
  boton.type = "button";
  boton.setAttribute("aria-expanded", "false");
  boton.setAttribute("aria-controls", "chat");

  const panel = nodo("section", "chat");
  panel.id = "chat";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Chat con ArmandoGPT");
  panel.innerHTML = `
    <header class="chat-head">
      <div><p class="chat-title">ArmandoGPT</p><p class="eyebrow">Modelo Armando-2 · en línea</p></div>
      <div class="chat-acciones">
        <button class="pill chat-reset" type="button" aria-label="Empezar un chat nuevo">Nuevo chat</button>
        <button class="pill chat-close" type="button" aria-label="Cerrar el chat">×</button>
      </div>
    </header>
    <ol class="chat-log" aria-live="polite"></ol>
    <div class="chat-sug" id="chat-sug"></div>
    <form class="chat-form">
      <label class="visually-hidden" for="chat-input">Tu pregunta</label>
      <button class="pill chat-ideas" type="button" aria-expanded="false" aria-controls="chat-sug" aria-label="Ver ideas para preguntar">Ideas</button>
      <input id="chat-input" autocomplete="off" maxlength="200" placeholder="Pregúntale algo a Armando…">
      <button class="pill pill-primary chat-enviar" type="submit">Enviar</button>
    </form>`;

  const log = panel.querySelector(".chat-log");
  const form = panel.querySelector("form");
  const input = panel.querySelector("input");
  const enviar = panel.querySelector(".chat-enviar");
  const sug = panel.querySelector(".chat-sug");
  const ideas = panel.querySelector(".chat-ideas");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const espera = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  let ocupado = false;
  let detener = false;
  let turno = 0; // sube con cada "Nuevo chat"; una respuesta de un turno viejo se descarta

  const mensaje = (quien, texto) => {
    const li = nodo("li", `chat-msg chat-${quien}`, texto);
    log.append(li);
    log.scrollTop = log.scrollHeight;
    return li;
  };

  // Tarjeta de la llamada a función: nombre(args) y luego el resultado.
  const tarjetaFuncion = (li, ev) => {
    const caja = nodo("div", "chat-tool");
    const args = Object.entries(ev.args).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(", ");
    caja.append(nodo("span", "chat-tool-call", `ƒ ${ev.nombre}(${args})`));
    const res = nodo("span", "chat-tool-res", ev.estado || "ejecutando…");
    res.classList.add("chat-tool-esperando");
    caja.append(res);
    li.prepend(caja);
    return () => { res.classList.remove("chat-tool-esperando"); res.textContent = "→ " + JSON.stringify(ev.resultado); };
  };

  const modoDetener = (si) => {
    enviar.textContent = si ? "Detener" : "Enviar";
    enviar.classList.toggle("chat-detener", si);
    enviar.setAttribute("aria-label", si ? "Detener la respuesta" : "Enviar");
  };

  const responder = async (pregunta) => {
    if (ocupado || !pregunta.trim()) return;
    ocupado = true;
    const miTurno = turno;
    detener = false;
    modoDetener(true);
    mensaje("yo", pregunta);
    const li = mensaje("bot", "");
    li.classList.add("chat-pensando");
    li.dataset.pensando = azar(PENSANDO);
    li.setAttribute("aria-busy", "true");
    await espera(450 + Math.random() * 500);
    let texto = null;
    let funcion = null;
    for (const ev of responderStream(pregunta)) {
      if (detener || miTurno !== turno) break;
      if (ev.tipo === "funcion") {
        funcion = ev.nombre;
        li.classList.remove("chat-pensando");
        const listo = tarjetaFuncion(li, ev);
        log.scrollTop = log.scrollHeight;
        await espera(900 + Math.random() * 600);
        listo();
        await espera(250);
        continue;
      }
      if (!texto) { li.classList.remove("chat-pensando"); texto = document.createTextNode(""); li.append(texto); }
      if (ev.texto === "\n") { texto.data += " "; continue; }
      texto.data += ev.texto === "…" || !texto.data || texto.data.endsWith(" ") ? ev.texto : " " + ev.texto;
      log.scrollTop = log.scrollHeight;
      await espera(30 + Math.random() * 55);
    }
    if (miTurno !== turno) return; // el chat se reinició mientras contestaba
    li.classList.remove("chat-pensando");
    if (!texto) { texto = document.createTextNode(""); li.append(texto); }
    if (detener) texto.data += " [detenido]";
    li.append(nodo("span", "chat-stats", funcion ? `función: ${funcion} · 0 GPUs · 1 tamal` : azar(ESTADISTICAS)));
    li.removeAttribute("aria-busy");
    log.scrollTop = log.scrollHeight;
    modoDetener(false);
    ocupado = false;
  };

  // Las sugerencias que disparan una función llevan la marca ƒ.
  SUGERENCIAS.forEach((s) => {
    const b = nodo("button", "pill chat-chip");
    b.type = "button";
    if (elegirFuncion(s)) { b.classList.add("chat-chip-fn"); b.append(nodo("span", "chat-chip-f", "ƒ")); }
    b.append(document.createTextNode(s));
    b.addEventListener("click", () => { plegarIdeas(); responder(s); });
    sug.append(b);
  });

  // Después de la primera pregunta las sugerencias se pliegan en el botón "Ideas" junto al input.
  const plegarIdeas = () => {
    panel.classList.add("chat-iniciado");
    sug.classList.remove("chat-sug-abierta");
    ideas.setAttribute("aria-expanded", "false");
  };
  ideas.addEventListener("click", () => {
    const abierta = sug.classList.toggle("chat-sug-abierta");
    ideas.setAttribute("aria-expanded", String(abierta));
  });

  const BIENVENIDA_FLOTANTE = "¡Qué onda! Soy ArmandoGPT. Pregúntame lo que quieras y te contesto ahorita. Advertencia: no sé mucho, pero lo digo con mucha seguridad.";
  const BIENVENIDA_EN_LINEA = "¡Qué onda! Soy ArmandoGPT, la IA de Armando. Pregúntame lo que quieras y te contesto ahorita. También sé la hora, cuánto falta para la quincena, tu horóscopo y cuántos tamales alcanzan con tu sueldo. Advertencia: no sé mucho, pero lo digo con mucha seguridad.";

  const reiniciar = () => {
    turno++;
    detener = false;
    ocupado = false;
    modoDetener(false);
    log.replaceChildren();
    panel.classList.remove("chat-iniciado");
    sug.classList.remove("chat-sug-abierta");
    ideas.setAttribute("aria-expanded", "false");
    mensaje("bot", panel.classList.contains("chat-inline") ? BIENVENIDA_EN_LINEA : BIENVENIDA_FLOTANTE);
    input.focus();
  };
  panel.querySelector(".chat-reset").addEventListener("click", reiniciar);

  const abrir = (si) => {
    panel.hidden = !si;
    boton.hidden = si;
    boton.setAttribute("aria-expanded", String(si));
    if (si) {
      if (!log.children.length) mensaje("bot", BIENVENIDA_FLOTANTE);
      input.focus();
    } else boton.focus();
  };

  boton.addEventListener("click", () => abrir(true));
  panel.querySelector(".chat-close").addEventListener("click", () => abrir(false));
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (ocupado) detener = true; else if (!panel.classList.contains("chat-inline")) abrir(false); } });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (ocupado) { detener = true; return; }
    const q = input.value;
    input.value = "";
    if (q.trim()) plegarIdeas();
    responder(q);
  });

  // Si la página trae un <div id="armandogpt">, el chat vive ahí, siempre abierto; si no, botón flotante.
  const enLinea = document.getElementById("armandogpt");
  if (enLinea) {
    panel.classList.add("chat-inline");
    panel.hidden = false;
    panel.querySelector(".chat-close").remove();
    mensaje("bot", BIENVENIDA_EN_LINEA);
    enLinea.append(panel);
  } else {
    document.body.append(boton, panel);
  }
})();
