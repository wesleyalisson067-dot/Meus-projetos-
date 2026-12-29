// Pele que dobra sem estrangular: troca a mistura linear de ossos do Three por quatérnios duplos.
// Na mistura linear, o ponto entre dois ossos corta caminho em linha reta e o cotovelo, o joelho e o ombro murcham;
// aqui ele gira em arco em volta da junta. Vale para tudo que usa ossos (pele, roupa, pelo e a sombra deles) sem mudar malhas nem pesos.
// Osso com escala própria (algumas feras) volta sozinho para a mistura linear.
import * as THREE from 'three';
const PARS = `
#ifdef USE_SKINNING
vec4 artQ( mat3 m ) {
	float t = m[0][0] + m[1][1] + m[2][2]; vec4 q;
	if ( t > 0. ) { float s = sqrt( t + 1. ) * 2.; q = vec4( ( m[1][2] - m[2][1] ) / s, ( m[2][0] - m[0][2] ) / s, ( m[0][1] - m[1][0] ) / s, .25 * s ); }
	else if ( m[0][0] > m[1][1] && m[0][0] > m[2][2] ) { float s = sqrt( max( 1. + m[0][0] - m[1][1] - m[2][2], 1e-8 ) ) * 2.; q = vec4( .25 * s, ( m[1][0] + m[0][1] ) / s, ( m[2][0] + m[0][2] ) / s, ( m[1][2] - m[2][1] ) / s ); }
	else if ( m[1][1] > m[2][2] ) { float s = sqrt( max( 1. + m[1][1] - m[0][0] - m[2][2], 1e-8 ) ) * 2.; q = vec4( ( m[1][0] + m[0][1] ) / s, .25 * s, ( m[2][1] + m[1][2] ) / s, ( m[2][0] - m[0][2] ) / s ); }
	else { float s = sqrt( max( 1. + m[2][2] - m[0][0] - m[1][1], 1e-8 ) ) * 2.; q = vec4( ( m[2][0] + m[0][2] ) / s, ( m[2][1] + m[1][2] ) / s, .25 * s, ( m[0][1] - m[1][0] ) / s ); }
	return q.w < 0. ? - q : q;
}
// soma um osso, medido a partir do osso principal (coordenada pequena: não perde precisão longe da origem)
void artSoma( mat4 A, mat3 inv, mat4 B, float w, inout vec4 q, inout vec4 d, inout mat4 lin, inout float ok, inout float g ) {
	if ( w < .003 ) return;
	mat3 r = inv * mat3( B ); vec3 t = inv * ( B[3].xyz - A[3].xyz );
	ok *= step( abs( dot( r[0], r[0] ) - 1. ) + abs( dot( r[1], r[1] ) - 1. ) + abs( dot( r[2], r[2] ) - 1. ), .03 );
	vec4 k = artQ( r ); g = min( g, mix( 1., k.w, min( w * 4., 1. ) ) ); q += k * w; d += .5 * w * vec4( t * k.w + cross( t, k.xyz ), - dot( t, k.xyz ) );
	lin[0].xyz += r[0] * w; lin[1].xyz += r[1] * w; lin[2].xyz += r[2] * w; lin[3].xyz += t * w;
}
mat4 artMistura( mat4 A, mat4 B, mat4 Cc, mat4 D, vec4 w ) {
	float e = dot( A[0].xyz, A[0].xyz ); mat3 inv = transpose( mat3( A ) ) / e; vec4 q = vec4( 0., 0., 0., w.x ), d = vec4( 0. ); float ok = 1., g = 1.;
	mat4 lin = mat4( w.x ); lin[3] = vec4( 0., 0., 0., 1. );
	artSoma( A, inv, B, w.y, q, d, lin, ok, g ); artSoma( A, inv, Cc, w.z, q, d, lin, ok, g ); artSoma( A, inv, D, w.w, q, d, lin, ok, g );
	float n = 1. / max( length( q ), 1e-5 ); q *= n; d *= n;
	vec3 p = q.xyz + q.xyz, a = q.xyz * p, b = vec3( q.x * p.y, q.x * p.z, q.y * p.z ), c = q.w * p;
	mat4 m = mat4( 1. - a.y - a.z, b.x + c.z, b.y - c.y, 0., b.x - c.z, 1. - a.x - a.z, b.z + c.x, 0., b.y + c.y, b.z - c.x, 1. - a.x - a.y, 0., 2. * ( d.xyz * q.w - d.w * q.xyz + cross( q.xyz, d.xyz ) ), 1. );
	// giro grande (braço no alto, joelho todo dobrado): o arco puro incha a dobra, então cede um pouco para a reta
	float k = ok * mix( .92, .45, smoothstep( .15, .5, 1. - g ) ); return A * ( m * k + lin * ( 1. - k ) );
}
#endif
`;
const C = THREE.ShaderChunk;
if (!C.artOk && !globalThis.PELE_LINEAR) {
  C.artOk = '';
  C.skinning_pars_vertex += PARS;
  C.skinbase_vertex += `
#ifdef USE_SKINNING
	if ( skinWeight.x < .996 && skinWeight.x > .003 ) { mat4 artM = artMistura( boneMatX, boneMatY, boneMatZ, boneMatW, skinWeight ); boneMatX = artM; boneMatY = artM; boneMatZ = artM; boneMatW = artM; }
#endif
`;
}
