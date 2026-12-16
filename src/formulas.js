// Original, syllabus-aligned reference. Angles in calculus are radians.
const f=(name,formula,use,example)=>({name,formula,use,example});
export const formulaGroups=[
{id:'foundation-3',title:'Foundations · algebra & trigonometry',keywords:'basics trig identity pythagoras angle quadratic fractions exponent algebra radians degrees',items:[
f('Fraction addition','a/b + c/d = (ad + bc)/(bd)','Use a common denominator; b,d ≠ 0.','1/2 + 1/3 = 5/6'),
f('Exponent rules','aᵐaⁿ = aᵐ⁺ⁿ; (aᵐ)ⁿ = aᵐⁿ; a⁻ⁿ = 1/aⁿ','For integer powers when defined; a ≠ 0 for negative powers.','2³ × 2² = 32'),
f('Quadratic roots','x = (−b ± √(b² − 4ac))/(2a)','Solve ax² + bx + c = 0; a ≠ 0.','x² − 5x + 6 = 0 gives x = 2 or 3'),
f('Pythagoras','h² = p² + b²','Right triangle: h is hypotenuse.','3² + 4² = 5²'),
f('Trig ratios','sin θ = opposite/hypotenuse; cos θ = adjacent/hypotenuse; tan θ = opposite/adjacent','SOH CAH TOA.','For a 3–4–5 triangle, sin θ = 3/5 and cos θ = 4/5'),
f('Reciprocal and quotient identities','csc θ = 1/sin θ; sec θ = 1/cos θ; cot θ = 1/tan θ; tan θ = sin θ/cos θ','Only where denominators are nonzero.','tan 45° = 1'),
f('Pythagorean identities','sin²θ + cos²θ = 1; 1 + tan²θ = sec²θ; 1 + cot²θ = csc²θ','Simplify and prove identities where defined.','1 − sin²θ = cos²θ'),
f('Angle sums','sin(A ± B) = sin A cos B ± cos A sin B; cos(A ± B) = cos A cos B ∓ sin A sin B','Expand angles.','sin 75° = sin(45° + 30°)'),
f('Double-angle identities','sin 2θ = 2 sin θ cos θ; cos 2θ = cos²θ − sin²θ = 1 − 2 sin²θ','Reduce trig powers.','sin 90° = 2 sin 45° cos 45°'),
f('Degrees and radians','θ(rad) = θ(deg) × π/180; θ(deg) = θ(rad) × 180/π','Calculus uses radians.','60° = π/3'),
f('Common angles','θ: 0°, 30°, 45°, 60°, 90°\nsin: 0, 1/2, √2/2, √3/2, 1\ncos: 1, √3/2, √2/2, 1/2, 0','Memorize sine ascending and cosine descending.','cos 60° = 1/2')
]},
{id:'math-1',title:'Coordinate systems',keywords:'polar cartesian rectangular cylindrical spherical distance midpoint coordinates',items:[
f('2D distance','d = √((x₂−x₁)² + (y₂−y₁)²)','Distance between two rectangular points.','(0,0) to (3,4): d = 5'),
f('3D distance','d = √((x₂−x₁)² + (y₂−y₁)² + (z₂−z₁)²)','Distance in space.','(0,0,0) to (1,2,2): d = 3'),
f('Midpoint','M = ((x₁+x₂)/2, (y₁+y₂)/2)','Average each coordinate (same rule for z).','(0,2), (4,6) → (2,4)'),
f('Polar to rectangular','x = r cos θ; y = r sin θ','Use matching angle units.','(2,60°) → (1,√3)'),
f('Rectangular to polar','r = √(x²+y²); θ = atan2(y,x)','Use the correct quadrant. At the origin angle is arbitrary.','(−1,1) → (√2,135°)'),
f('Cylindrical coordinates','x = r cos θ; y = r sin θ; z = z','Polar coordinates extended by height.','(2,90°,3) → (0,2,3)'),
f('Spherical coordinates','x = ρ sin φ cos θ; y = ρ sin φ sin θ; z = ρ cos φ','θ is azimuth, φ measured from +z; ρ ≥ 0.','(ρ,θ,φ) = (2,0°,90°) → (2,0,0)'),
f('Rectangular to spherical','ρ = √(x²+y²+z²); θ = atan2(y,x); φ = arccos(z/ρ)','ρ > 0; on z-axis azimuth is arbitrary.','(0,0,2) → ρ = 2, φ = 0')
]},
{id:'math-2',title:'Elementary coordinate geometry',keywords:'conic line parabola ellipse hyperbola circle eccentricity focus translation asymptote',items:[
f('Slope and line','m = (y₂−y₁)/(x₂−x₁); y−y₁ = m(x−x₁)','Nonvertical line.','Through (1,2), slope 3: y−2 = 3(x−1)'),
f('Distance from point to line','d = |Ax₀+By₀+C|/√(A²+B²)','Distance to Ax+By+C=0; A,B not both zero.','(0,3) to y=0: d = 3'),
f('Circle','(x−h)² + (y−k)² = R²','Center (h,k), radius R.','x²+y² = 25 has radius 5'),
f('Parabola','y² = 4ax; focus (a,0); directrix x = −a','For a>0, opens right; swap x,y for vertical orientation.','y²=8x: a=2'),
f('Ellipse','x²/a² + y²/b² = 1; c² = a²−b²; e = c/a','Horizontal major axis, a>b>0.','x²/25 + y²/9 = 1: c=4, e=4/5'),
f('Hyperbola','x²/a² − y²/b² = 1; c² = a²+b²; e = c/a','Horizontal transverse axis; asymptotes y = ±(b/a)x.','x²/9 − y²/16 = 1: c=5'),
f('Translation of axes','x = X+h; y = Y+k','Move the origin to (h,k); complete squares first.','(x−2)²+(y+1)²=9 → X²+Y²=9'),
f('Polar conic','r = ℓ/(1 ± e cos θ) or ℓ/(1 ± e sin θ)','Focus at pole; ℓ is semi-latus rectum, choose sign/orientation from directrix.','e=1 parabola; e<1 ellipse; e>1 hyperbola')
]},
{id:'math-3',title:'Vectors and solid geometry',keywords:'vector magnitude dot cross projection angle triple plane sphere cylinder cone direction cosine',items:[
f('Vector magnitude','|a| = √(aₓ²+aᵧ²+a_z²); â = a/|a|','Unit vector when a ≠ 0.','(3,4,0) has length 5 and unit vector (3/5,4/5,0)'),
f('Resultant and subtraction','a ± b = (aₓ±bₓ, aᵧ±bᵧ, a_z±b_z)','Operate component by component.','(1,2,3)+(2,0,1)=(3,2,4)'),
f('Dot product','a·b = aₓbₓ+aᵧbᵧ+a_zb_z = |a||b|cos θ','Zero means perpendicular for nonzero vectors.','(1,2,3)·(2,1,0)=4'),
f('Angle and projection','cos θ = (a·b)/(|a||b|); proj_b a = ((a·b)/|b|²)b','Nonzero vectors for angle, nonzero b for projection.','(3,4) projected onto (1,0) = (3,0)'),
f('Cross product','a×b = (aᵧb_z−a_zbᵧ, a_zbₓ−aₓb_z, aₓbᵧ−aᵧbₓ)','Perpendicular vector; |a×b| = |a||b|sin θ.','(1,0,0)×(0,1,0)=(0,0,1)'),
f('Area and triple product','Parallelogram = |a×b|; triangle = ½|a×b|; volume = |a·(b×c)|','Signed scalar triple product vanishes for coplanar vectors.','Unit coordinate vectors form volume 1'),
f('Vector triple product','a×(b×c) = b(a·c) − c(a·b)','Order matters.','i×(j×i)=j'),
f('Line in 3D','r = r₀ + t d','Point r₀, direction d ≠ 0.','r=(1,2,3)+t(0,1,0)'),
f('Plane and distance','n·(r−r₀)=0; d=|Ax₀+By₀+Cz₀+D|/√(A²+B²+C²)','Plane normal n=(A,B,C) ≠ 0.','Distance from (0,0,5) to z=2 is 3'),
f('Standard surfaces','Sphere: x²+y²+z²=R²; cylinder: x²+y²=R²; cone: x²+y²=k²z²; ellipsoid: x²/a²+y²/b²+z²/c²=1','Centered standard examples.','x²+y²+z²=9 is a sphere of radius 3')
]},
{id:'math-4',title:'Applications of differentiation',keywords:'derivative differentiation calculus chain product quotient limit lhopital taylor maclaurin maximum minimum slope curvature asymptote related rates',items:[
f('Power rule and constant','d(xⁿ)/dx = nxⁿ⁻¹; d(c)/dx=0','Where defined.','d(x³)/dx=3x²'),
f('Product and quotient rules','(uv)′=u′v+uv′; (u/v)′=(u′v−uv′)/v²','v ≠ 0.','d(x sin x)/dx=sin x+x cos x'),
f('Chain rule','d[f(g(x))]/dx=f′(g(x))g′(x)','Differentiate outside, multiply by inside derivative.','d((2x+1)³)/dx = 6(2x+1)²'),
f('Trig derivatives','(sin x)′=cos x; (cos x)′=−sin x; (tan x)′=sec²x; (cot x)′=−csc²x; (sec x)′=sec x tan x; (csc x)′=−csc x cot x','Radians; wherever defined.','d(sin 3x)/dx=3 cos 3x'),
f('Exponential and logarithmic','(eˣ)′=eˣ; (aˣ)′=aˣ ln a; (ln |x|)′=1/x','a>0; x ≠ 0 for log absolute value.','d(ln(2x))/dx=1/x for x>0'),
f('Inverse trig derivatives','(arcsin x)′=1/√(1−x²); (arccos x)′=−1/√(1−x²); (arctan x)′=1/(1+x²)','First two for |x|<1.','d(arctan x)/dx=1/(1+x²)'),
f('Tangent and normal','y−y₀=f′(x₀)(x−x₀); m_normal=−1/f′(x₀)','Normal is vertical if tangent is horizontal.','At x=2, y=x²: tangent slope 4'),
f('Related rates','dV/dt = (dV/dr)(dr/dt)','Differentiate relationship with respect to time.','V=4πr³/3 → dV/dt=4πr² dr/dt'),
f('Rolle and mean value','Rolle: f′(c)=0; MVT: f′(c)=(f(b)−f(a))/(b−a)','Continuous on [a,b], differentiable on (a,b); Rolle additionally f(a)=f(b).','f=x² on [1,3]: c=2'),
f('L’Hôpital’s rule','lim f/g = lim f′/g′','Only eligible 0/0 or ∞/∞ forms when the theorem’s hypotheses hold.','lim(x→0) sin x/x = 1'),
f('Stationary points','f′(c)=0; f″(c)>0 local min; f″(c)<0 local max','Second derivative test inconclusive when zero; examine endpoints and nondifferentiable points too.','f=x²: local min at 0'),
f('Taylor and Maclaurin','f(x)=f(a)+f′(a)(x−a)+f″(a)(x−a)²/2!+…','Taylor expansion when convergent to f; Maclaurin has a=0.','eˣ=1+x+x²/2!+x³/3!+…'),
f('Standard Maclaurin series','sin x=x−x³/3!+x⁵/5!−…; cos x=1−x²/2!+x⁴/4!−…; ln(1+x)=x−x²/2+x³/3−…','Sin/cos all real x; log series for |x|<1.','sin x≈x for small x in radians'),
f('Curvature and radius','κ=|y″|/(1+y′²)^(3/2); R=1/κ','Smooth graph; radius finite when κ>0.','Straight line has κ=0'),
f('Linear asymptote','m=lim(x→±∞) f(x)/x; b=lim(x→±∞)[f(x)−mx]','If both limits finite, y=mx+b in that direction.','(x²+1)/x has y=x')
]},
{id:'math-5',title:'Applications of the definite integral',keywords:'integral integration area volume arc length solid revolution polar disk washer shell',items:[
f('Power and log integrals','∫xⁿ dx=xⁿ⁺¹/(n+1)+C (n≠−1); ∫dx/x=ln|x|+C','C is integration constant.','∫x² dx=x³/3+C'),
f('Standard integrals','∫eˣ dx=eˣ+C; ∫sin x dx=−cos x+C; ∫cos x dx=sin x+C; ∫sec²x dx=tan x+C','Verify by differentiating.','∫2 cos x dx=2 sin x+C'),
f('Substitution and parts','∫f(g(x))g′(x)dx=∫f(u)du; ∫u dv=uv−∫v du','Use u=g(x) for chain patterns, parts for suitable products.','∫2x cos(x²)dx=sin(x²)+C'),
f('Fundamental theorem','∫ₐᵇ f(x)dx=F(b)−F(a), F′=f','For continuous f on the interval.','∫₀¹ x² dx=1/3'),
f('Area between curves','A=∫ₐᵇ |f(x)−g(x)| dx','Split at intersections if finding upper minus lower.','Between x and x² on [0,1]: A=1/6'),
f('Disk / washer volume','V=π∫ₐᵇ (R²−r²) dx','R and r are outer and inner radii about horizontal axis.','Radius 2, height 3 gives 12π'),
f('Cylindrical shells','V=2π∫ radius × height dx','For vertical rotation axis, nonoverlapping shells.','Rotate y=x on [0,1] about y-axis: 2π/3'),
f('Arc length','L=∫ₐᵇ √(1+(dy/dx)²) dx','Smooth curve y=f(x).','y=x on [0,1]: √2'),
f('Surface of revolution','S=2π∫ₐᵇ |y|√(1+y′²) dx','Rotation about x-axis.','Horizontal y=2 on [0,3]: S=12π'),
f('Polar area and arc','A=½∫αᵝ r² dθ; L=∫αᵝ √(r²+(dr/dθ)²)dθ','Angle in radians; nonoverlapping region.','Full circle r=2: A=4π'),
f('Polar volume about x-axis','V=π∫ y² dx = π∫ r² sin²θ (r′ cosθ−r sinθ)dθ','For a single-valued nonnegative profile with x increasing; washers if inner radius exists.','Convert x=r cosθ, y=r sinθ first')
]},
{id:'math-6',title:'Functions of several variables',keywords:'multivariable partial derivative homogeneous euler total gradient chain hessian limit continuity',items:[
f('Partial derivatives','fₓ=∂f/∂x; fᵧ=∂f/∂y','Differentiate one variable, hold others constant.','f=x²y+3y: fₓ=2xy; fᵧ=x²+3'),
f('Second partials','fₓₓ=∂²f/∂x²; fₓᵧ=∂(fₓ)/∂y; fᵧₓ=∂(fᵧ)/∂x','Mixed partials equal when continuous near the point.','f=x²y: fₓₓ=2y, fₓᵧ=2x'),
f('Total differential','df=fₓ dx+fᵧ dy','Differentiable f.','f=xy: df=y dx+x dy'),
f('Multivariable chain rule','dz/dt=fₓ dx/dt+fᵧ dy/dt','z=f(x(t),y(t)).','z=x²+y², x=t, y=2t → dz/dt=10t'),
f('Gradient and directional derivative','∇f=(fₓ,fᵧ,f_z); Dᵤf=∇f·u','u must be a unit vector.','∇(x²+y²)=(2x,2y)'),
f('Euler’s theorem','xfₓ+yfᵧ=nf','Differentiable homogeneous function of degree n: f(tx,ty)=tⁿf(x,y).','f=x²+y²: x(2x)+y(2y)=2f'),
f('Second-order Euler identity','x²fₓₓ+2xyfₓᵧ+y²fᵧᵧ=n(n−1)f','Twice continuously differentiable homogeneous f.','For x²+y², left side=2x²+2y²'),
f('Continuity','lim((x,y)→(a,b)) f(x,y) = f(a,b)','Limit must agree along every path.','f=x+y is continuous at (0,0)')
]},
{id:'math-7',title:'Multiple integrals',keywords:'double triple integral jacobian polar cylindrical spherical change variables fubini area volume',items:[
f('Double integral','∬ᴿ f(x,y)dA = ∫ₐᵇ [∫ from g₁(x) to g₂(x) f(x,y) dy] dx','Integrate inside first; bounds describe region.','∫₀¹∫₀² 1 dy dx=2'),
f('Area and volume','A=∬ᴿ 1 dA; V=∬ᴿ f(x,y)dA (f≥0)','Integrate over the base region.','For f=3 on unit square, V=3'),
f('Triple integral','∭ᴰ f(x,y,z)dV; volume = ∭ᴰ 1 dV','Use three nested integrals and appropriate limits.','Unit cube volume=1'),
f('Jacobian change of variables','dx dy=|∂(x,y)/∂(u,v)| du dv','Jacobian determinant; valid one-to-one smooth transform where applicable.','x=2u, y=3v → |J|=6'),
f('Polar area element','dA=r dr dθ','r≥0; do not forget factor r.','Disk radius 2: ∫ from 0 to 2π [∫₀² r dr] dθ=4π'),
f('Cylindrical volume element','dV=r dr dθ dz','Angular bounds in radians.','Cylinder radius R, height h: πR²h'),
f('Spherical volume element','dV=ρ² sinφ dρ dφ dθ','φ measured from +z.','Sphere radius R: 4πR³/3')
]},
{id:'math-8',title:'Matrix algebra',keywords:'matrix matrices determinant inverse transpose rank cramers cramer gauss jordan adjoint cofactor hermitian orthogonal nilpotent involutory idempotent',items:[
f('Addition and multiplication','(A+B)ᵢⱼ=aᵢⱼ+bᵢⱼ; (AB)ᵢⱼ=Σₖ aᵢₖbₖⱼ','Addition same dimensions; multiplication inner dimensions match.','[1 2] × [3;4] = 11'),
f('Transpose','(Aᵀ)ᵢⱼ=Aⱼᵢ; (AB)ᵀ=BᵀAᵀ','Switch rows and columns; transpose reverses product order.','[1 2;3 4]ᵀ=[1 3;2 4]'),
f('2×2 determinant','|a b; c d|=ad−bc','Multiply primary diagonal, subtract other diagonal.','|2 3;1 4|=8−3=5'),
f('3×3 determinant','|a b c; d e f; g h i|=a(ei−fh)−b(di−fg)+c(dh−eg)','Expand first row with +, −, + signs.','|1 2 3;0 1 4;5 6 0|=1'),
f('Minors and cofactors','Mᵢⱼ=det(matrix deleting row i, column j); Cᵢⱼ=(−1)ⁱ⁺ʲ Mᵢⱼ','Signs alternate in checkerboard pattern.','C₁₂=−M₁₂'),
f('Adjugate and inverse','adj(A)=Cᵀ; A⁻¹=adj(A)/det(A)','Square matrix with det(A) ≠ 0.','If A=diag(2,3), A⁻¹=diag(1/2,1/3)'),
f('2×2 inverse','[a b; c d]⁻¹ = [d −b; −c a]/(ad−bc)','Swap diagonal entries and negate off-diagonal entries.','[2 1;1 1]⁻¹=[1 −1;−1 2]'),
f('Determinant properties','det(AB)=det(A)det(B); det(Aᵀ)=det(A); det(kA)=kⁿdet(A)','For n×n matrices. Swapping rows changes sign; adding row multiples leaves det unchanged.','det(2A)=4det(A) for 2×2 A'),
f('Cramer’s rule','xᵢ=det(Aᵢ)/det(A)','Replace column i of coefficient matrix A with right-hand side b; det(A) ≠ 0.','x+y=5, x−y=1 → x=3, y=2'),
f('Gauss–Jordan elimination','[A | I] → [I | A⁻¹]; [A | b] → RREF','Allowed operations: swap rows, multiply row by nonzero, add row multiple.','Eliminate entries above and below each pivot.'),
f('Rank and solutions','rank(A)=rank([A|b]) for consistency; unique if common rank = number of unknowns','Otherwise infinite solutions if consistent and rank smaller.','A zero row with nonzero RHS means inconsistent.'),
f('Special matrices','Symmetric Aᵀ=A; skew-symmetric Aᵀ=−A; orthogonal AᵀA=I; Hermitian Aᴴ=A','Hermitian uses conjugate transpose.','I is symmetric and orthogonal.'),
f('Power-related special matrices','Idempotent A²=A; involutory A²=I; nilpotent Aᵏ=0 for some positive integer k','Check by multiplication.','[0 1;0 0]²=0, so nilpotent.')
]}
];
export const formulaCount=formulaGroups.reduce((sum,g)=>sum+g.items.length,0);
export function findFormulas(query='',id='all'){
 const q=query.trim().toLowerCase();
 return formulaGroups.filter(g=>id==='all'||id===g.id).map(g=>({...g,items:g.items.filter(i=>!q||[i.name,i.formula,i.use,i.example,g.title,g.keywords].join(' ').toLowerCase().includes(q))})).filter(g=>g.items.length);
}
