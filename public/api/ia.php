<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
  http_response_code(204);
  exit;
}

function salir(int $status, array $payload): void {
  http_response_code($status);
  echo json_encode($payload, JSON_UNESCAPED_UNICODE);
  exit;
}

function colorDe(string $nuevo, string $previo = ''): string {
  $nuevo = trim($nuevo);
  if (preg_match('/^(quitar|ninguno|none|transparente)$/i', $nuevo)) return '';
  if (preg_match('/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $nuevo)) return strtolower($nuevo);
  $nombres = [
    'azul' => '#1d4e89',
    'marino' => '#122a44',
    'blanco' => '#ffffff',
    'negro' => '#16181d',
    'rojo' => '#aa151b',
    'verde' => '#0f8f5b',
    'dorado' => '#c4a46a',
    'gris' => '#eef1f6',
    'rosa' => '#f4d7e3',
  ];
  $clave = mb_strtolower($nuevo);
  if (isset($nombres[$clave])) return $nombres[$clave];
  return preg_match('/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $previo) ? strtolower($previo) : '';
}

function textoOpcional(string $nuevo, string $previo, int $max): string {
  $nuevo = trim($nuevo);
  if (preg_match('/^(quitar|ninguno|none)$/i', $nuevo)) return '';
  $limpio = limpiar($nuevo, $max);
  if ($limpio !== '') return $limpio;
  return limpiar($previo, $max);
}

function banderaDe($nuevo, $previo): bool {
  if (is_bool($nuevo)) return $nuevo;
  $texto = mb_strtolower(trim((string) $nuevo));
  if (in_array($texto, ['1', 'si', 'sí', 'true', 'yes'], true)) return true;
  if (in_array($texto, ['0', 'no', 'quitar', 'false'], true)) return false;
  return (bool) $previo;
}

function extrasDe(array $datos, ?array $actual): array {
  $base = is_array($actual) && is_array($actual['extras'] ?? null) ? $actual['extras'] : [];
  $nuevo = is_array($datos['extras'] ?? null) ? $datos['extras'] : [];
  $texto = function (string $clave, int $max) use ($nuevo, $base): string {
    if (!array_key_exists($clave, $nuevo)) return limpiar((string) ($base[$clave] ?? ''), $max);
    return textoOpcional((string) $nuevo[$clave], (string) ($base[$clave] ?? ''), $max);
  };
  $bandera = function (string $clave) use ($nuevo, $base): bool {
    if (!array_key_exists($clave, $nuevo)) return (bool) ($base[$clave] ?? false);
    return banderaDe($nuevo[$clave], $base[$clave] ?? false);
  };
  $enum = function (string $clave, array $opciones, string $defecto) use ($nuevo, $base): string {
    $previo = (string) ($base[$clave] ?? '');
    if (!array_key_exists($clave, $nuevo)) return in_array($previo, $opciones, true) ? $previo : $defecto;
    $valor = mb_strtolower(trim((string) $nuevo[$clave]));
    if (in_array($valor, $opciones, true)) return $valor;
    return in_array($previo, $opciones, true) ? $previo : $defecto;
  };
  $frases = function (string $clave, int $max, int $largo) use ($nuevo, $base): array {
    if (!array_key_exists($clave, $nuevo)) {
      return array_values(array_filter(array_map(fn ($item) => limpiar((string) $item, $largo), (array) ($base[$clave] ?? []))));
    }
    if (is_string($nuevo[$clave]) && preg_match('/^(quitar|ninguno|none)$/i', trim($nuevo[$clave]))) return [];
    $salida = [];
    foreach (array_slice(is_array($nuevo[$clave]) ? $nuevo[$clave] : [], 0, $max) as $item) {
      $limpio = limpiar((string) $item, $largo);
      if ($limpio !== '') $salida[] = $limpio;
    }
    return $salida;
  };
  $filas = function (string $clave, array $campos, int $max) use ($nuevo, $base): array {
    if (!array_key_exists($clave, $nuevo)) return is_array($base[$clave] ?? null) ? array_slice($base[$clave], 0, $max) : [];
    if (is_string($nuevo[$clave]) && preg_match('/^(quitar|ninguno|none)$/i', trim($nuevo[$clave]))) return [];
    $salida = [];
    foreach (array_slice(is_array($nuevo[$clave]) ? $nuevo[$clave] : [], 0, $max) as $item) {
      if (!is_array($item)) continue;
      $fila = [];
      $tiene = false;
      foreach ($campos as $campo => $largo) {
        if ($campo === 'estrellas') {
          $fila['estrellas'] = max(1, min(5, (int) ($item['estrellas'] ?? 5)));
          continue;
        }
        if ($campo === 'destacado') {
          $fila['destacado'] = banderaDe($item['destacado'] ?? false, false);
          continue;
        }
        $fila[$campo] = limpiar((string) ($item[$campo] ?? ''), $largo);
        if ($fila[$campo] !== '') $tiene = true;
      }
      if ($tiene) $salida[] = $fila;
    }
    return $salida;
  };
  $degradado = (string) ($base['degradado'] ?? '');
  if (array_key_exists('degradado', $nuevo)) {
    $pedido = trim((string) $nuevo['degradado']);
    if (preg_match('/^(quitar|ninguno|none)$/i', $pedido)) $degradado = '';
    elseif (preg_match('/^(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})\s*,\s*(#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6})$/', $pedido, $colores)) {
      $degradado = strtolower($colores[1] . ',' . $colores[2]);
    }
  }
  $video = (string) ($base['video'] ?? '');
  if (array_key_exists('video', $nuevo)) {
    $pedido = trim((string) $nuevo['video']);
    if (preg_match('/^(quitar|ninguno|none)$/i', $pedido)) $video = '';
    elseif (preg_match('/youtu\.be|youtube\.com|vimeo\.com/i', $pedido)) $video = mb_substr($pedido, 0, 200);
  }
  $countdown = (string) ($base['countdown'] ?? '');
  if (array_key_exists('countdown', $nuevo)) {
    $pedido = trim((string) $nuevo['countdown']);
    if (preg_match('/^(quitar|ninguno|none)$/i', $pedido)) $countdown = '';
    elseif (preg_match('/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/', $pedido)) $countdown = $pedido;
  }
  $medicion = (string) ($base['medicion'] ?? '');
  if (array_key_exists('medicion', $nuevo)) {
    $pedido = trim((string) $nuevo['medicion']);
    if (preg_match('/^(quitar|ninguno|none)$/i', $pedido)) $medicion = '';
    elseif (preg_match('/^G-[A-Z0-9]{4,}$/', $pedido)) $medicion = $pedido;
  }
  $sobrePrevio = is_array($base['sobre'] ?? null) ? $base['sobre'] : [];
  if (!array_key_exists('sobre', $nuevo)) {
    $sobre = [
      'titulo' => limpiar((string) ($sobrePrevio['titulo'] ?? ''), 72),
      'texto' => limpiar((string) ($sobrePrevio['texto'] ?? ''), 320),
    ];
  } elseif (is_string($nuevo['sobre']) && preg_match('/^(quitar|ninguno|none)$/i', trim($nuevo['sobre']))) {
    $sobre = ['titulo' => '', 'texto' => ''];
  } else {
    $sobreNuevo = is_array($nuevo['sobre']) ? $nuevo['sobre'] : [];
    $sobre = [
      'titulo' => textoOpcional((string) ($sobreNuevo['titulo'] ?? ''), (string) ($sobrePrevio['titulo'] ?? ''), 72),
      'texto' => textoOpcional((string) ($sobreNuevo['texto'] ?? ''), (string) ($sobrePrevio['texto'] ?? ''), 320),
    ];
  }
  return [
    'hero' => $enum('hero', ['columnas', 'completo', 'imagen', 'video', 'ancho'], ''),
    'degradado' => $degradado,
    'video' => $video,
    'overlay' => $bandera('overlay'),
    'countdown' => $countdown,
    'badges' => $frases('badges', 4, 32),
    'impacto' => $bandera('impacto'),
    'navFija' => $bandera('navFija'),
    'zigzag' => $bandera('zigzag'),
    'testimonios' => $filas('testimonios', ['nombre' => 40, 'texto' => 180, 'estrellas' => 1], 4),
    'logos' => $frases('logos', 8, 28),
    'faq' => $filas('faq', ['pregunta' => 90, 'respuesta' => 220], 6),
    'precios' => $filas('precios', ['nombre' => 28, 'precio' => 24, 'detalle' => 80, 'destacado' => 1], 3),
    'galeria' => $bandera('galeria'),
    'estadisticas' => $filas('estadisticas', ['numero' => 16, 'etiqueta' => 32], 4),
    'sobre' => $sobre,
    'franja' => $texto('franja', 90),
    'formulario' => $enum('formulario', ['contacto', 'mensaje', 'newsletter', 'descarga', 'pasos'], 'contacto'),
    'validacion' => $bandera('validacion'),
    'privacidad' => $bandera('privacidad'),
    'pais' => $bandera('pais'),
    'ctaRepetido' => $bandera('ctaRepetido'),
    'footerColumnas' => $bandera('footerColumnas'),
    'mapa' => $texto('mapa', 120),
    'legales' => $bandera('legales'),
    'newsletter' => $bandera('newsletter'),
    'copyright' => $texto('copyright', 80),
    'redes' => $texto('redes', 120),
    'whatsappFlotante' => $bandera('whatsappFlotante'),
    'volverArriba' => $bandera('volverArriba'),
    'cookies' => $bandera('cookies'),
    'oferta' => $texto('oferta', 90),
    'fuente' => $enum('fuente', ['moderna', 'clasica', 'impacto'], 'moderna'),
    'animacion' => $bandera('animacion'),
    'minimalista' => $bandera('minimalista'),
    'ilustracion' => $bandera('ilustracion'),
    'oscuroToggle' => $bandera('oscuroToggle'),
    'medicion' => $medicion,
  ];
}

function limpiar(string $value, int $max): string {
  $text = trim(preg_replace('/\s+/u', ' ', strip_tags($value)) ?? '');
  return mb_substr($text, 0, $max);
}

$openai = require __DIR__ . '/clave.php';
if (!is_string($openai) || $openai === '') {
  salir(500, ['error' => 'Falta la llave de la IA.']);
}

$raw = file_get_contents('php://input') ?: '';
$body = json_decode($raw, true);
if (!is_array($body)) {
  salir(400, ['error' => 'No entendí el pedido.']);
}

$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
$token = '';
if (preg_match('/Bearer\s+(\S+)/i', $auth, $match)) {
  $token = $match[1];
} elseif (is_string($body['token'] ?? null)) {
  $token = $body['token'];
}
if ($token === '') {
  salir(401, ['error' => 'Tu sesión venció. Entra otra vez.']);
}

$supabase = 'https://gwfqsawsuydbrszdpgah.supabase.co';
$anon = 'sb_publishable_Sa_4BEeRDq_5q2fwAH8GKw_fNNaCOXs';
$verificar = curl_init($supabase . '/auth/v1/user');
curl_setopt_array($verificar, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 20,
  CURLOPT_HTTPHEADER => [
    'apikey: ' . $anon,
    'Authorization: Bearer ' . $token,
  ],
]);
curl_setopt($verificar, CURLOPT_RETURNTRANSFER, true);
$usuarioRaw = curl_exec($verificar);
$sesion = (int) curl_getinfo($verificar, CURLINFO_HTTP_CODE);
curl_close($verificar);
$usuario = json_decode(is_string($usuarioRaw) ? $usuarioRaw : '', true);
$userId = is_array($usuario) ? (string) ($usuario['id'] ?? '') : '';
if ($sesion !== 200 || $userId === '') {
  salir(401, ['error' => 'Tu sesión venció. Entra otra vez.']);
}

function usoDe($datos): array {
  $uso = is_array($datos['usage'] ?? null) ? $datos['usage'] : [];
  $entrada = (int) ($uso['prompt_tokens'] ?? $uso['input_tokens'] ?? 0);
  $salida = (int) ($uso['completion_tokens'] ?? $uso['output_tokens'] ?? 0);
  $total = (int) ($uso['total_tokens'] ?? 0);
  if ($total === 0) $total = $entrada + $salida;
  return ['entrada' => $entrada, 'salida' => $salida, 'total' => $total];
}

function sumarUso(array $base, array $extra): array {
  return [
    'entrada' => ($base['entrada'] ?? 0) + ($extra['entrada'] ?? 0),
    'salida' => ($base['salida'] ?? 0) + ($extra['salida'] ?? 0),
    'total' => ($base['total'] ?? 0) + ($extra['total'] ?? 0),
  ];
}

function pedirTexto(string $key, string $system, array $messages, int $max): array {
  $chat = array_merge([['role' => 'system', 'content' => $system]], $messages);
  $peticion = curl_init('https://api.openai.com/v1/chat/completions');
  curl_setopt_array($peticion, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 50,
    CURLOPT_HTTPHEADER => [
      'Content-Type: application/json',
      'Authorization: Bearer ' . $key,
    ],
    CURLOPT_POSTFIELDS => json_encode([
      'model' => 'gpt-4o-mini',
      'temperature' => 0.4,
      'max_tokens' => $max,
      'messages' => $chat,
    ], JSON_UNESCAPED_UNICODE),
  ]);
  $respuesta = curl_exec($peticion);
  $codigo = (int) curl_getinfo($peticion, CURLINFO_HTTP_CODE);
  curl_close($peticion);
  $datos = json_decode(is_string($respuesta) ? $respuesta : '', true);
  $texto = trim((string) ($datos['choices'][0]['message']['content'] ?? ''));
  if ($codigo !== 200 || $texto === '') {
    salir(502, ['error' => 'La IA no respondió. Intenta otra vez en un momento.']);
  }
  return ['texto' => $texto, 'tokens' => usoDe(is_array($datos) ? $datos : [])];
}

function leerJson(string $text): array {
  $trimmed = trim($text);
  $trimmed = preg_replace('/^```json\s*/i', '', $trimmed) ?? $trimmed;
  $trimmed = preg_replace('/^```\s*/', '', $trimmed) ?? $trimmed;
  $trimmed = preg_replace('/```$/', '', $trimmed) ?? $trimmed;
  $start = strpos($trimmed, '{');
  $end = strrpos($trimmed, '}');
  if ($start === false || $end === false || $end <= $start) {
    salir(502, ['error' => 'La IA no respondió. Intenta otra vez en un momento.']);
  }
  $datos = json_decode(substr($trimmed, $start, $end - $start + 1), true);
  return is_array($datos) ? $datos : [];
}

function generarFotos(string $openai, string $supabase, string $token, string $anon, string $userId, array $prompts, array &$tokens, string $estilo = 'foto'): array {
  $prompts = array_values(array_filter($prompts, fn ($item) => trim((string) $item) !== ''));
  if ($userId === '' || !$prompts) return [];
  $multi = curl_multi_init();
  $handles = [];
  foreach ($prompts as $indice => $prompt) {
    $peticion = curl_init('https://api.openai.com/v1/images/generations');
    curl_setopt_array($peticion, [
      CURLOPT_POST => true,
      CURLOPT_RETURNTRANSFER => true,
      CURLOPT_TIMEOUT => 50,
      CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $openai,
      ],
      CURLOPT_POSTFIELDS => json_encode([
        'model' => 'gpt-image-2.6-flare',
        'prompt' => ($estilo === 'ilustracion'
          ? 'Ilustración plana y limpia, sin texto, sin letras y sin logos. '
          : 'Fotografía realista, sin texto, sin letras, sin logos y sin marcas de agua. ') . $prompt,
        'size' => $indice === 0 ? '1024x1536' : '1024x1024',
        'quality' => 'low',
        'n' => 1,
      ]),
    ]);
    curl_multi_add_handle($multi, $peticion);
    $handles[] = $peticion;
  }
  $activo = null;
  do {
    curl_multi_exec($multi, $activo);
    if ($activo) curl_multi_select($multi);
  } while ($activo);

  $fotos = [];
  foreach ($handles as $indice => $peticion) {
    $raw = curl_multi_getcontent($peticion);
    $datos = json_decode(is_string($raw) ? $raw : '', true);
    if (is_array($datos)) $tokens = sumarUso($tokens, usoDe($datos));
    $codigo = base64_decode((string) ($datos['data'][0]['b64_json'] ?? ''), true);
    $origenUrl = (string) ($datos['data'][0]['url'] ?? '');
    curl_multi_remove_handle($multi, $peticion);
    curl_close($peticion);
    if ((!is_string($codigo) || $codigo === '') && $origenUrl !== '') {
      $bajar = curl_init($origenUrl);
      curl_setopt_array($bajar, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30, CURLOPT_FOLLOWLOCATION => true]);
      $bajado = curl_exec($bajar);
      curl_close($bajar);
      $codigo = is_string($bajado) ? $bajado : '';
    }
    if (!is_string($codigo) || $codigo === '') continue;
    $ruta = rawurlencode($userId) . '/' . time() . '-' . $indice . '-pagina.png';
    $subida = curl_init($supabase . '/storage/v1/object/medios/' . $ruta);
    curl_setopt_array($subida, [
      CURLOPT_POST => true,
      CURLOPT_RETURNTRANSFER => true,
      CURLOPT_TIMEOUT => 30,
      CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . $token,
        'apikey: ' . $anon,
        'Content-Type: image/png',
        'x-upsert: false',
      ],
      CURLOPT_POSTFIELDS => $codigo,
    ]);
    curl_exec($subida);
    $estado = (int) curl_getinfo($subida, CURLINFO_HTTP_CODE);
    curl_close($subida);
    if ($estado >= 200 && $estado < 300) {
      $fotos[] = [
        'url' => $supabase . '/storage/v1/object/public/medios/' . $ruta,
        'nombre' => $indice === 0 ? 'Portada' : 'Foto ' . $indice,
        'origen' => 'ia',
      ];
    }
  }
  curl_multi_close($multi);
  return $fotos;
}

$accion = (string) ($body['accion'] ?? 'chat');

if ($accion === 'chat') {
  $messages = is_array($body['messages'] ?? null) ? array_slice($body['messages'], -12) : [];
  $chat = [];
  foreach ($messages as $item) {
    if (!is_array($item)) continue;
    $rol = (string) ($item['role'] ?? '');
    $texto = trim((string) ($item['text'] ?? ''));
    if ($texto === '' || ($rol !== 'user' && $rol !== 'model')) continue;
    $chat[] = [
      'role' => $rol === 'model' ? 'assistant' : 'user',
      'content' => mb_substr($texto, 0, 1500),
    ];
  }
  while ($chat && $chat[0]['role'] !== 'user') {
    array_shift($chat);
  }
  if (!$chat) {
    salir(400, ['error' => 'Escribe una pregunta.']);
  }
  $context = mb_substr((string) ($body['context'] ?? ''), 0, 8000);
  $system = implode("\n", array_filter([
    'Eres el asistente de c2-me.app, un panel para campañas, contactos y ventas.',
    'Respondes en español, en frases cortas y concretas.',
    'No inventes cifras. Si un dato no viene en el contexto, di que no lo tienes.',
    'Si preguntan la fecha de un contacto, usa la fecha de la lista. Es el día en que dejó sus datos. No digas que te falta si está escrita.',
    'Una cuenta Demo o Pro solo tiene sus contactos. No hables de contactos de otra cuenta.',
    'No menciones el modelo ni hables de llaves o de servidores.',
    'Puedes explicar Campañas, Contactos, Clientes Potenciales, Informes, Marketing y Educación.',
    $context !== '' ? "Datos actuales del panel:\n{$context}" : '',
  ]));
  $respuesta = pedirTexto($openai, $system, $chat, 800);
  salir(200, ['text' => $respuesta['texto']]);
}

if ($accion === 'landing') {
  $pedido = limpiar((string) ($body['pedido'] ?? ''), 1500);
  $actual = is_array($body['actual'] ?? null) ? $body['actual'] : null;
  if (mb_strlen($pedido) < ($actual ? 2 : 8)) {
    salir(400, ['error' => $actual ? 'Dime qué quieres cambiar.' : 'Escribe un poco más. Con «vendo motos» alcanza para armar la página.']);
  }
  $persona = limpiar((string) ($body['persona'] ?? ''), 80);
  $forma = ' Devuelve solo JSON con kicker, titulo, subtitulo, beneficios (hasta 4 objetos con titulo y texto), pasos (3 objetos con titulo y texto), prueba, cta, fondo, footer, banner y extras. fondo es un color hex como #122a44, quitar para volver al claro, o vacío si no cambia. footer es una frase, quitar para sacarlo, o vacío si no cambia. banner es true solo si piden la imagen ancha arriba. extras solo lleva las claves del cambio pedido. Claves: hero (columnas, completo, imagen, video, ancho), degradado (#112233,#445566 o quitar), video (YouTube o Vimeo, o quitar), overlay, countdown (YYYY-MM-DDTHH:MM o quitar), badges (lista o quitar), impacto, navFija, zigzag, testimonios [{nombre,texto,estrellas}], logos (nombres o quitar), faq [{pregunta,respuesta}], precios [{nombre,precio,detalle,destacado}], galeria, estadisticas [{numero,etiqueta}], sobre {titulo,texto} o quitar, franja (texto o quitar), formulario (contacto, mensaje, newsletter, descarga, pasos), validacion, privacidad, pais, ctaRepetido, footerColumnas, mapa (dirección o quitar), legales, newsletter, copyright, redes, whatsappFlotante, volverArriba, cookies, oferta (texto o quitar), fuente (moderna, clasica, impacto), animacion, minimalista, ilustracion, oscuroToggle, medicion (ID G- o quitar). No inventes testimonios, precios, estadísticas, fechas, direcciones ni IDs. El chat en vivo es whatsappFlotante. No escribas HTML.';
  $system = $actual
    ? 'Actualizas una landing que ya existe. Aplica solo el cambio pedido y conserva el resto. El diseño pedido va en extras. Si no hay precio, fecha o garantía, no los inventes. No uses emojis.' . $forma
    : 'Armas el texto de una landing en español para un negocio real. Usa solo lo que te contaron. Si piden un diseño concreto, ponlo en extras. Si no hay precio, fecha o garantía, no los inventes. No uses frases vacías ni emojis.' . $forma;
  $contenido = $actual
    ? "Landing actual:\n" . json_encode($actual, JSON_UNESCAPED_UNICODE) . "\nCambio pedido:\n{$pedido}"
    : "Persona: " . ($persona !== '' ? $persona : 'el negocio') . "\nQué vende:\n{$pedido}";
  $respuesta = pedirTexto($openai, $system, [[
    'role' => 'user',
    'content' => $contenido,
  ]], 3200);
  $tokens = $respuesta['tokens'];
  $datos = leerJson($respuesta['texto']);
  $puntos = function ($value) {
    $lista = is_array($value) ? array_slice($value, 0, 4) : [];
    $salida = [];
    foreach ($lista as $item) {
      $titulo = limpiar(is_array($item) ? (string) ($item['titulo'] ?? '') : (string) $item, 48);
      $texto = is_array($item) ? limpiar((string) ($item['texto'] ?? ''), 160) : '';
      if ($titulo !== '') $salida[] = ['titulo' => $titulo, 'texto' => $texto];
    }
    return $salida;
  };
  $extras = extrasDe($datos, $actual);
  $fotos = [];
  if (is_array($body['fotos'] ?? null)) {
    foreach (array_slice($body['fotos'], 0, 4) as $foto) {
      if (is_array($foto) && is_string($foto['url'] ?? null) && $foto['url'] !== '') {
        $fotos[] = $foto;
      }
    }
  }
  if (!$fotos && (!$actual || !empty($body['regenerar']))) {
    $ideas = [$pedido];
    foreach (array_slice($puntos($datos['beneficios'] ?? []), 0, 3) as $punto) {
      $ideas[] = $punto['titulo'] . '. ' . $pedido;
    }
    $fotos = generarFotos($openai, $supabase, $token, $anon, $userId, array_slice($ideas, 0, 4), $tokens, !empty($extras['ilustracion']) ? 'ilustracion' : 'foto');
  }
  salir(200, [
    'tokens' => $tokens,
    'landing' => [
    'pedido' => $actual ? limpiar(trim((string) ($actual['pedido'] ?? '') . "\n" . $pedido), 1500) : $pedido,
    'kicker' => limpiar((string) ($datos['kicker'] ?? ''), 28),
    'titulo' => limpiar((string) ($datos['titulo'] ?? ''), 72),
    'subtitulo' => limpiar((string) ($datos['subtitulo'] ?? ''), 180),
    'beneficios' => $puntos($datos['beneficios'] ?? []),
    'pasos' => $puntos($datos['pasos'] ?? []),
    'prueba' => limpiar((string) ($datos['prueba'] ?? ''), 180),
    'cta' => limpiar((string) ($datos['cta'] ?? ''), 26) ?: 'Quiero que me contacten',
    'fondo' => colorDe((string) ($datos['fondo'] ?? ''), (string) ($actual['fondo'] ?? '')),
    'footer' => textoOpcional((string) ($datos['footer'] ?? ''), (string) ($actual['footer'] ?? ''), 180),
    'banner' => banderaDe($datos['banner'] ?? null, $actual['banner'] ?? false),
    'extras' => $extras,
    'imagenes' => $fotos,
    'imagenNota' => $fotos ? '' : 'La página quedó lista. Sube la foto en Multimedia.',
  ]]);
}

if ($accion === 'flujo') {
  $pedido = limpiar((string) ($body['pedido'] ?? ''), 800);
  if (mb_strlen($pedido) < 8) {
    salir(400, ['error' => 'Describe qué tiene que pasar.']);
  }
  $system = 'Conviertes un pedido en una automatización corta. Devuelve solo JSON con nombre y pasos (de 1 a 4). Cada paso tiene cuando y entonces. El entonces solo puede avisar en el panel, dejar un recordatorio o pasar el contacto a contactado. No prometas enviar WhatsApp, correo ni SMS. Español, sin emojis.';
  $respuesta = pedirTexto($openai, $system, [['role' => 'user', 'content' => $pedido]], 800);
  $datos = leerJson($respuesta['texto']);
  $pasos = [];
  foreach (array_slice(is_array($datos['pasos'] ?? null) ? $datos['pasos'] : [], 0, 4) as $paso) {
    if (!is_array($paso)) continue;
    $cuando = limpiar((string) ($paso['cuando'] ?? ''), 120);
    $entonces = limpiar((string) ($paso['entonces'] ?? ''), 120);
    if ($cuando !== '' && $entonces !== '') $pasos[] = ['cuando' => $cuando, 'entonces' => $entonces];
  }
  $nombre = limpiar((string) ($datos['nombre'] ?? ''), 48);
  if ($nombre === '' || !$pasos) {
    salir(502, ['error' => 'No se pudo armar la regla. Intenta de nuevo.']);
  }
  salir(200, ['flujo' => ['nombre' => $nombre, 'pedido' => $pedido, 'pasos' => $pasos]]);
}

salir(404, ['error' => 'No encontré esa acción.']);
