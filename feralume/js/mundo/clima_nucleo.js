// Núcleo de luz: uniformes globais + alteração dos chunks do Three (névoa da cor do céu, molhado, neve, sombra de nuvem, cascata, tom de filme).
// Vale para todo material padrão do Three. Os objetos em U são os MESMOS em todos os materiais (clone devolve a si mesmo).
import * as THREE from 'three';
const fixo = o => { o.clone = () => o; return o; };
const v4 = (x = 0, y = 0, z = 0, w = 0) => fixo(new THREE.Vector4(x, y, z, w));
const vazio = fixo(new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)); vazio.needsUpdate = true;
export const LUT_W = 192, LUT_H = 96;
export const U = {
  uFerCeu: { value: vazio },          // LUT do céu (azimute x raiz da elevação)
  uFerNev: { value: v4() },           // densidade base, densidade do vale, altura do vale, 1/escala de altura
  uFerLig: { value: v4() },           // x: céu ligado, y: interior, z: brilho da névoa, w: tempo
  uFerDen: { value: v4() },           // névoa de interior: rgb + densidade
  uFerCli: { value: v4() },           // umidade, neve, chuva, sombra de nuvem (força)
  uFerNuv: { value: v4() },           // deslocamento xz da nuvem, cobertura, altura
  uFerLuz: { value: v4(0, 1, 0, 0) }, // direção da luz principal
  uFerG0: { value: v4() },            // dessaturar, dano, olho de fera, vinheta
  uFerG1: { value: v4() },            // tinta das sombras, contraste (0 = neutro)
  uFerG2: { value: v4() },            // tinta das luzes, saturação (0 = neutro)
  uFerRes: { value: v4(0, 0, 0, 0) }, // resolução do quadro
  uFerRim: { value: v4() },           // cor da luz de contorno dos personagens (HDR)
};
// para outros módulos usarem no próprio onBeforeCompile: s.uniforms.uUmidade = UMIDADE
export const UMIDADE = { value: 0 }, NEVE = { value: 0 };
export function trocarLut(t) { fixo(t); t.isRenderTargetTexture = false; U.uFerCeu.value = t; for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u?.uFerCeu) u.uFerCeu.value = t; } }

export const GLSL_CEU = /* glsl */`
uniform sampler2D uFerCeu; uniform vec4 uFerNev, uFerLig, uFerDen, uFerCli, uFerNuv, uFerLuz;
vec3 ferCeu( vec3 d ) { // cor do céu na direção d
	float v = sqrt( clamp( asin( clamp( d.y, 0.0, 1.0 ) ) * 0.63662, 0.0, 1.0 ) );
	return texture2D( uFerCeu, vec2( atan( d.z, d.x ) * 0.1591549 + 0.5, ( v * ${LUT_H - 1}.0 + 0.5 ) / ${LUT_H}.0 ) ).rgb;
}
float ferOd( float y0, vec3 d, float dist ) { // profundidade óptica com névoa de altura
	float k = d.y * uFerNev.w, x = clamp( k * dist, - 30.0, 30.0 ), a = uFerNev.y * exp( clamp( ( uFerNev.z - y0 ) * uFerNev.w, - 30.0, 2.5 ) );
	return uFerNev.x * dist + min( a * dist * ( abs( x ) > 1e-3 ? ( 1.0 - exp( - x ) ) / x : 1.0 ), 40.0 );
}
vec3 ferNevoa( vec3 cor, vec3 rel, float y0 ) {
	float dist = max( length( rel ), 1e-3 ); vec3 d = rel / dist;
	vec3 T = exp( - ferOd( y0, d, dist ) * vec3( 0.74, 0.93, 1.24 ) );
	vec3 fora = cor * T + ferCeu( vec3( d.x, max( d.y, 0.012 ), d.z ) ) * uFerLig.z * ( 1.0 - T );
	float t = exp( - uFerDen.w * dist );
	return mix( fora, cor * t + uFerDen.rgb * ( 1.0 - t ), uFerLig.y );
}
float ferH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float ferR( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( ferH( i ), ferH( i + vec2( 1, 0 ) ), f.x ), mix( ferH( i + vec2( 0, 1 ) ), ferH( i + 1.0 ), f.x ), f.y ); }
`;
// AgX (Troy Sobotka; ajuste polinomial de Benjamin Wrensch, MIT) com contraste e cor de cinema por cima. Tudo zero = neutro.
export const GLSL_TOM = /* glsl */`
uniform vec4 uFerG0, uFerG1, uFerG2, uFerRes;
vec3 ferAgX( vec3 c ) {
	const mat3 A = mat3( 0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104 );
	const mat3 B = mat3( 1.19687900512017, - 0.0528968517574562, - 0.0529716355144438, - 0.0980208811401368, 1.15190312990417, - 0.0980434501171241, - 0.0990297440797205, - 0.0989611768448433, 1.15107367264116 );
	c = clamp( ( log2( max( A * c, 1e-10 ) ) + 12.47393 ) / 16.5, 0.0, 1.0 );
	vec3 x2 = c * c, x4 = x2 * x2;
	c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
	c = pow( max( c, 0.0 ), vec3( 1.16 + uFerG1.w ) ) * 1.045;
	c = mix( vec3( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), c, 1.28 + uFerG2.w );
	return pow( clamp( B * c, 0.0, 1.0 ), vec3( 2.2 ) );
}
float ferIGN( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
vec3 ferTom( vec3 c, float expo ) { // entra HDR linear, sai linear pronto para a conversão sRGB
	vec2 q = uFerRes.x > 0.0 ? gl_FragCoord.xy / uFerRes.xy - 0.5 : vec2( 0.0 ); float r = dot( q, q );
	c = max( c, 0.0 ) * expo * ( 1.0 - uFerG0.w * smoothstep( 0.08, 0.6, r ) );
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c *= 1.0 + mix( uFerG1.rgb, uFerG2.rgb, smoothstep( 0.0, 0.7, l / ( l + 0.25 ) ) );
	c = ferAgX( c );
	l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c = mix( c, vec3( l ), uFerG0.x );
	c = mix( c, pow( l, 0.9 ) * vec3( 0.42, 0.66, 0.92 ) * 0.8 * ( 1.0 - 1.1 * r ), uFerG0.z * 0.86 );
	c = mix( c, vec3( l * 0.55 + 0.05, 0.004, 0.002 ), clamp( uFerG0.y * smoothstep( 0.03, 0.46, r ), 0.0, 0.92 ) );
	return max( c + ( ferIGN( gl_FragCoord.xy ) - 0.5 ) * ( 0.0035 * sqrt( max( l, 0.0 ) ) + 0.0006 ), 0.0 );
}
`;
const C = THREE.ShaderChunk, orig = {}; for (const k of ['fog_pars_vertex', 'fog_vertex', 'fog_pars_fragment', 'fog_fragment', 'tonemapping_fragment', 'tonemapping_pars_fragment', 'lights_physical_fragment', 'lights_fragment_begin', 'shadowmap_pars_fragment']) orig[k] = C[k];
const troca = (s, a, b) => { if (!s.includes(a)) console.warn('clima_nucleo: trecho não encontrado no Three', a.slice(0, 50)); return s.replace(a, b); };
export function aplicarChunks({ cascata = false } = {}) {
  C.fog_pars_vertex = `#ifdef USE_FOG
	varying float vFogDepth; varying vec3 vFerRel; varying float vFerNuv, vFerAtor; uniform vec4 uFerCli, uFerNuv, uFerLuz;
	float ferHv( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
	float ferRv( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( ferHv( i ), ferHv( i + vec2( 1, 0 ) ), f.x ), mix( ferHv( i + vec2( 0, 1 ) ), ferHv( i + 1.0 ), f.x ), f.y ); }
#endif`;
  C.fog_vertex = `#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
	vFerRel = ( isOrthographic ? vec3( 0.0 ) : mvPosition.xyz ) * mat3( viewMatrix ); // posição no mundo relativa à câmera
	vFerNuv = 1.0;
	#ifdef USE_SKINNING
	vFerAtor = 1.0; // personagens e feras
	#else
	vFerAtor = 0.0;
	#endif
	if ( uFerCli.w > 0.0 ) {
		vec3 ferP = vFerRel + cameraPosition;
		vec2 ferQ = ( ferP.xz + uFerLuz.xz / max( uFerLuz.y, 0.12 ) * ( uFerNuv.w - ferP.y ) + uFerNuv.xy ) / 620.0;
		vFerNuv = 1.0 - uFerCli.w * smoothstep( - 0.13, 0.13, ferRv( ferQ ) * 0.68 + ferRv( ferQ * 2.7 + 5.0 ) * 0.32 - 1.0 + uFerNuv.z );
	}
#endif`;
  C.fog_pars_fragment = orig.fog_pars_fragment + '\n#ifdef USE_FOG\n\tvarying vec3 vFerRel; varying float vFerNuv, vFerAtor; uniform vec4 uFerRim;\n' + GLSL_CEU + '\n#endif\n';
  const nev = `#if defined( USE_FOG ) && ! defined( FER_FEITO )
	#define FER_FEITO
	if ( uFerLig.x > 0.5 ) {
		#ifdef FER_ADITIVO
			gl_FragColor.rgb *= exp( - ( uFerLig.y > 0.5 ? uFerDen.w * length( vFerRel ) : ferOd( cameraPosition.y, normalize( vFerRel ), length( vFerRel ) ) ) );
		#else
			gl_FragColor.rgb = ferNevoa( gl_FragColor.rgb, vFerRel, cameraPosition.y );
		#endif
	} else {
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor ); }
#endif
`;
  C.fog_fragment = nev; C.tonemapping_fragment = nev + orig.tonemapping_fragment; // a névoa entra ANTES do tom de filme
  C.tonemapping_pars_fragment = orig.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', GLSL_TOM + 'vec3 CustomToneMapping( vec3 color ) { return ferTom( color, toneMappingExposure ); }');
  // molhado, poça e neve
  C.lights_physical_fragment = orig.lights_physical_fragment + `
#if defined( USE_FOG ) && ! defined( SEM_CLIMA )
	if ( uFerCli.x + uFerCli.y > 0.004 ) {
		vec3 ferUp = viewMatrix[ 1 ].xyz, ferPw = vFerRel + cameraPosition; float ferC = dot( normal, ferUp );
		float ferM = uFerCli.x * ( 0.5 + 0.5 * smoothstep( - 0.5, 0.7, ferC ) ), ferPor = ( 1.0 - metalnessFactor ) * smoothstep( 0.25, 0.85, material.roughness );
		material.diffuseColor *= mix( vec3( 1.0 ), vec3( 0.50, 0.52, 0.55 ), ferM * ferPor );
		material.roughness = mix( material.roughness, max( 0.16, material.roughness * 0.42 ), ferM * 0.85 );
		#if ! defined( DOUBLE_SIDED ) && ! defined( USE_ALPHATEST ) && ! defined( SEM_POCA )
		float ferL = dot( normalize( nonPerturbedNormal ), ferUp );
		if ( uFerCli.x > 0.25 && ferL > 0.95 ) { // poças nas partes planas
			float ferN = ferR( ferPw.xz * 0.55 ) * 0.6 + ferR( ferPw.xz * 1.9 + 7.0 ) * 0.28 + ferR( ferPw.xz * 6.1 ) * 0.12;
			float ferP = smoothstep( 0.95, 0.985, ferL ) * smoothstep( 0.80 - 0.32 * uFerCli.x, 0.86 - 0.32 * uFerCli.x, ferN + ( 1.0 - ferC ) * - 0.5 );
			if ( ferP > 0.0 ) {
				vec3 ferO = ferUp;
				if ( uFerCli.z > 0.02 && dot( vFerRel, vFerRel ) < 900.0 ) { // anéis de gota
					vec2 g = ferPw.xz * 3.2, id = floor( g ), f = g - id - 0.5; float h = ferH( id ), t = fract( uFerLig.w * ( 1.1 + h ) + h * 7.0 ), r = length( f + ( vec2( h, fract( h * 17.0 ) ) - 0.5 ) * 0.4 );
					float o = sin( ( r - t * 0.45 ) * 48.0 ) * smoothstep( 0.09, 0.0, abs( r - t * 0.45 ) ) * ( 1.0 - t ) * step( h, uFerCli.z );
					ferO = normalize( ferUp + mat3( viewMatrix ) * vec3( f.x, 0.0, f.y ) * o * 0.9 );
				}
				normal = normalize( mix( normal, ferO, ferP ) ); material.roughness = mix( material.roughness, 0.045, ferP ); material.diffuseColor *= 1.0 - 0.45 * ferP;
				material.specularColor = mix( material.specularColor, vec3( 0.025 ), ferP );
			}
		}
		#endif
		if ( uFerCli.y > 0.004 ) {
			float ferN = ferR( ferPw.xz * 1.3 + ferPw.y ) * 0.5 + ferR( ferPw.xz * 7.0 ) * 0.3 + ferR( ferPw.xz * 31.0 ) * 0.2;
			float ferS = smoothstep( 0.0, 0.22, ferC * 0.75 + ferN * 0.5 - 1.22 + uFerCli.y * 0.85 );
			material.diffuseColor = mix( material.diffuseColor, mix( vec3( 0.60, 0.68, 0.80 ), vec3( 0.86, 0.88, 0.90 ), smoothstep( 0.25, 0.7, ferR( ferPw.xz * 0.11 ) * 0.55 + ferN * 0.45 ) ), ferS ); material.specularColor = mix( material.specularColor, vec3( 0.03 ), ferS );
			material.roughness = mix( material.roughness, 0.78, ferS ); normal = normalize( mix( normal, normalize( nonPerturbedNormal ), ferS * 0.6 ) );
		}
	}
#endif
`;
  // contorno de luz em quem tem esqueleto: separa a pessoa do fundo, sem passe extra
  C.lights_physical_fragment += `
#if defined( USE_FOG ) && ! defined( SEM_CONTORNO )
	if ( vFerAtor > 0.5 && uFerLig.x > 0.5 ) {
		float ferF = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ); ferF = ferF * ferF * ferF;
		float ferD = dot( normal, mat3( viewMatrix ) * uFerLuz.xyz ) * 0.5 + 0.5, ferA = dot( normal, viewMatrix[ 1 ].xyz ) * 0.3 + 0.7;
		totalEmissiveRadiance += uFerRim.rgb * ferF * ferA * ( 0.35 + 0.65 * ferD ) * ( material.diffuseColor * 1.6 + 0.3 );
	}
#endif
`;
  // sombra: borda que some, 2ª cascata (luz direcional 1 com intensidade 0 só empresta o mapa) e sombra das nuvens
  let L = orig.lights_fragment_begin;
  L = troca(L, 'getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
		#ifdef USE_FOG
		directLight.color *= vFerNuv;
		#endif`);
  const chama = 'getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] )';
  L = troca(L, `directLight.color *= ( directLight.visible && receiveShadow ) ? ${chama} : 1.0;`, `if ( directLight.visible && receiveShadow ) {
			vec2 ferB = abs( vDirectionalShadowCoord[ i ].xy - 0.5 ) * 2.0; float ferF = smoothstep( 0.84, 0.99, max( ferB.x, ferB.y ) ), ferS = 1.0;
			#if defined( FER_CASCATA ) && ( UNROLLED_LOOP_INDEX == 0 ) && NUM_DIR_LIGHT_SHADOWS > 1
				if ( ferF > 0.0 ) { vec2 ferB2 = abs( vDirectionalShadowCoord[ 1 ].xy - 0.5 ) * 2.0; DirectionalLightShadow l2 = directionalLightShadows[ 1 ];
					ferS = mix( getShadow( directionalShadowMap[ 1 ], l2.shadowMapSize, l2.shadowIntensity, l2.shadowBias, l2.shadowRadius, vDirectionalShadowCoord[ 1 ] ), 1.0, smoothstep( 0.8, 0.98, max( ferB2.x, ferB2.y ) ) ); }
			#endif
			if ( ferF < 1.0 ) ferS = mix( ${chama}, ferS, ferF );
			directLight.color *= ferS;
		}`);
  if (cascata) { // não gasta conta com a luz emprestada
    const i = L.lastIndexOf('RE_Direct( directLight, geometryPosition', L.indexOf('#if ( NUM_RECT_AREA_LIGHTS')), f = L.indexOf(';', i) + 1;
    L = '#define FER_CASCATA\n' + L.slice(0, i) + '\n#if ! ( ( UNROLLED_LOOP_INDEX == 1 ) && NUM_DIR_LIGHT_SHADOWS > 1 )\n' + L.slice(i, f) + '\n#endif\n' + L.slice(f);
  }
  C.lights_fragment_begin = L;
  // sombra básica com interpolação (nível baixo): borda macia por 4 leituras
  C.shadowmap_pars_fragment = troca(orig.shadowmap_pars_fragment, 'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );', `vec2 st = shadowCoord.xy * shadowMapSize - 0.5, sf = fract( st ), su = ( floor( st ) + 0.5 ) / shadowMapSize, sd = 1.0 / shadowMapSize;
			sf = smoothstep( 0.0, 1.0, sf );
			shadow = mix( mix( texture2DCompare( shadowMap, su, shadowCoord.z ), texture2DCompare( shadowMap, su + vec2( sd.x, 0.0 ), shadowCoord.z ), sf.x ), mix( texture2DCompare( shadowMap, su + vec2( 0.0, sd.y ), shadowCoord.z ), texture2DCompare( shadowMap, su + sd, shadowCoord.z ), sf.x ), sf.y );`);
}
export function injetar(u) { for (const k in U) if (!u[k]) u[k] = U[k]; return u; }
let feito = false;
export function instalar(op) {
  aplicarChunks(op); if (feito) return; feito = true;
  for (const k in THREE.ShaderLib) { const s = THREE.ShaderLib[k]; if (s.uniforms) injetar(s.uniforms); }
  injetar(THREE.UniformsLib.fog);
  // ShaderMaterial alheio sem onBeforeCompile próprio também recebe os uniformes; material aditivo só perde luz na névoa
  const P = THREE.Material.prototype;
  P.onBeforeCompile = function (s) { if (s?.uniforms) injetar(s.uniforms); if (s && this.blending === THREE.AdditiveBlending) s.fragmentShader = '#define FER_ADITIVO\n' + s.fragmentShader; };
  P.customProgramCacheKey = function () { return this.onBeforeCompile.toString() + (this.blending === THREE.AdditiveBlending ? 'a' : ''); };
}
instalar();
