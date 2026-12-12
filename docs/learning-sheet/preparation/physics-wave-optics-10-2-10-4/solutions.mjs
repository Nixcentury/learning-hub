const math = String.raw;

const solutions = {
  'problem-2-1': [[2], ['หาผลต่างทางเดินก่อน แล้วตรวจเงื่อนไขแถบสว่างเมื่อแสงออกจากสองสลิตด้วยเฟสตรงกัน', 'Find the path difference, then test the bright-fringe condition for slits in phase.'], math`
\Delta r &= |39.96-38.40|\;\mu\mathrm m
 &= 1.56\;\mu\mathrm m
 &= 1560\;\mathrm{nm}
\Delta r &= m\lambda
m &= \frac{\Delta r}{\lambda}
 &= \frac{1560\;\mathrm{nm}}{520\;\mathrm{nm}}
 &= 3`, ['ผลต่างทางเดิน 1.56 µm เป็น 3 เท่าของความยาวคลื่น จึงเป็นแถบสว่างอันดับ 3', 'The path difference is 1.56 µm, three wavelengths, so this is the third bright fringe.']],
  'problem-2-2': [[2,3], ['หาผลต่างทางเดินแล้วเทียบกับความยาวคลื่น ถ้าได้จำนวนเต็มบวกครึ่ง ให้ตรวจอันดับแถบมืด', 'Compare the path difference with the wavelength. A half-integer multiple meets the dark-fringe condition.'], math`
\Delta r &= |39.70-38.40|\;\mu\mathrm m
 &= 1.30\;\mu\mathrm m
 &= 1300\;\mathrm{nm}
\Delta r &= (m_{\mathrm D}-\tfrac12)\lambda
\frac{\Delta r}{\lambda} &= m_{\mathrm D}-\tfrac12
m_{\mathrm D} &= \frac{\Delta r}{\lambda}+\frac12
 &= \frac{1300\;\mathrm{nm}}{520\;\mathrm{nm}}+\frac12
 &= 3`, ['ผลต่างทางเดินเท่ากับ 2.5 ความยาวคลื่น จึงเป็นแถบมืดอันดับ 3', 'The path difference is 2.5 wavelengths, giving the third dark fringe.']],
  'problem-2-3': [[2,3], ['แปลงผลต่างทางเดินเป็นนาโนเมตร แล้วลองหาอันดับจากเงื่อนไขสว่างและมืดแยกกัน', 'Convert the path difference to nanometres and test the bright and dark conditions separately.'], math`
\Delta r &= 1170\;\mathrm{nm}
\Delta r &= m_{\mathrm B}\lambda
m_{\mathrm B} &= \frac{\Delta r}{\lambda}
m_{\mathrm B} &= \frac{1170\;\mathrm{nm}}{520\;\mathrm{nm}}
 &= 2.25
\Delta r &= (m_{\mathrm D}-\tfrac12)\lambda
m_{\mathrm D} &= \frac{1170\;\mathrm{nm}}{520\;\mathrm{nm}}+\frac12
 &= 2.75`, ['ทั้งสองค่าไม่เป็นจำนวนเต็ม จุดนี้จึงมีความเข้มระหว่างสว่างสุดกับมืดสนิท', 'Neither order is an integer. The intensity is between a maximum and a minimum.']],
  'problem-3-1': [[9], ['โจทย์ให้ใช้มุมเล็ก ระยะหนึ่งช่วงบนฉากหาได้จากความยาวคลื่น ระยะฉาก และระยะห่างสลิต', 'For small angles, get the spacing from the wavelength, screen distance and slit separation.'], math`
\Delta x &\approx \frac{\lambda L}{d}
 &\approx \frac{(600\times10^{-9}\;\mathrm m)(1.80\;\mathrm m)}{0.30\times10^{-3}\;\mathrm m}
 &\approx 3.60\times10^{-3}\;\mathrm m
 &\approx 3.60\;\mathrm{mm}`, ['แถบสว่างติดกันห่างประมาณ 3.60 mm', 'Adjacent bright fringes are approximately 3.60 mm apart.']],
  'problem-3-2': [[7,9], ['สว่างอันดับ 2 อยู่ห่างจากกลางสองช่วง ใช้ระยะหนึ่งช่วงที่หาได้ในข้อ ก.', 'The second bright fringe is two intervals from the centre. Use the spacing from part A.'], math`
|x_{\mathrm B,2}| &\approx 2\Delta x
 &\approx 2(3.60\;\mathrm{mm})
 &\approx 7.20\;\mathrm{mm}`, ['แถบสว่างอันดับ 2 อยู่ที่พิกัดประมาณ ±7.20 mm เมื่อกำหนดให้แนวกลางเป็นศูนย์', 'The second maxima are at approximately ±7.20 mm relative to the centre.']],
  'problem-3-3': [[8,9], ['มืดอันดับ 2 อยู่กึ่งกลางระหว่างสว่างอันดับ 1 กับ 2 จึงอยู่ห่างจากกลางหนึ่งช่วงครึ่ง', 'The second dark fringe is midway between the first and second bright fringes, one and a half intervals from the centre.'], math`
|x_{\mathrm D,2}| &\approx (2-\tfrac12)\Delta x
 &\approx (1.5)(3.60\;\mathrm{mm})
 &\approx 5.40\;\mathrm{mm}`, ['แถบมืดอันดับ 2 อยู่ประมาณ ±5.40 mm จากแนวกลาง', 'The second minima are approximately ±5.40 mm from the centre.']],
  'problem-4-1': [[], [], '', ['มี 5 ช่วง เพราะแต่ละช่วงอยู่ระหว่างกึ่งกลางของแถบสองแถบที่ติดกัน', 'There are five intervals, one between each pair of adjacent fringe centres.']],
  'problem-4-2': [[13], ['อ่านจากกึ่งกลางแถบแรกถึงแถบสุดท้าย แล้วหารด้วย 5 ช่วง', 'Subtract the first centre reading from the last and divide by five intervals.'], math`
D &= (27.5-12.5)\;\mathrm{mm}
 &= 15.0\;\mathrm{mm}
\Delta x &= \frac{D}{5}
 &= \frac{15.0\;\mathrm{mm}}{5}
 &= 3.0\;\mathrm{mm}`, ['แถบสว่างติดกันห่าง 3.0 mm', 'Adjacent bright fringes are 3.0 mm apart.']],
  'problem-4-3': [[8,9], ['ในแบบจำลองมุมเล็ก แถบมืดอยู่กึ่งกลางระหว่างแถบสว่างที่ติดกัน', 'In the small-angle model, a dark fringe lies midway between adjacent bright fringes.'], math`
D_{\mathrm{BD}} &\approx \frac{\Delta x}{2}
 &\approx \frac{3.0\;\mathrm{mm}}{2}
 &\approx 1.5\;\mathrm{mm}`, ['สว่างกับมืดที่อยู่ติดกันห่างประมาณ 1.5 mm', 'Adjacent bright and dark fringes are about 1.5 mm apart.']],
  'problem-5-1': [[9], ['จัดรูปสมการระยะห่างแถบเพื่อหา λ แปลงระยะที่เป็นมิลลิเมตรให้เป็นเมตรก่อนแทนค่า', 'Rearrange the fringe-spacing equation for the wavelength and convert the millimetre distances to metres.'], math`
\Delta x &\approx \frac{\lambda L}{d}
d\Delta x &\approx \lambda L
\lambda &\approx \frac{d\Delta x}{L}
 &\approx \frac{(0.40\times10^{-3}\;\mathrm m)(2.75\times10^{-3}\;\mathrm m)}{2.00\;\mathrm m}
 &\approx 5.50\times10^{-7}\;\mathrm m
 &\approx 550\;\mathrm{nm}`, ['แสงมีความยาวคลื่นประมาณ 550 nm', 'The wavelength is approximately 550 nm.']],
  'problem-5-2': [[9], ['เมื่อรู้ระยะห่างแถบและความยาวคลื่น ให้จัดรูปสมการเพื่อหาระยะระหว่างสลิต', 'Rearrange the fringe-spacing equation to find the slit separation.'], math`
\Delta x &\approx \frac{\lambda L}{d}
d\Delta x &\approx \lambda L
d &\approx \frac{\lambda L}{\Delta x}
 &\approx \frac{(550\times10^{-9}\;\mathrm m)(2.00\;\mathrm m)}{5.50\times10^{-3}\;\mathrm m}
 &\approx 2.00\times10^{-4}\;\mathrm m
 &\approx 0.200\;\mathrm{mm}`, ['สลิตทั้งสองห่างประมาณ 0.200 mm', 'The slits are approximately 0.200 mm apart.']],
  'problem-5-3': [[8,9,15], ['ในแบบจำลองสลิตคู่ แถบมืดแรกอยู่ห่างจากแนวกลางครึ่งช่วงทั้งซ้ายและขวา', 'In the double-slit model, the first minima are half an interval from the centre on each side.'], math`
W_0 &= 2|x_{\mathrm D,1}|
 &\approx 2\left(\frac{\Delta x}{2}\right)
 &\approx \Delta x`, ['ความกว้างแถบสว่างกลางและระยะห่างแถบสว่างติดกันจึงประมาณ 5.50 mm ทั้งคู่', 'The central bright fringe and the adjacent-fringe spacing are both about 5.50 mm.']],
  'problem-6-1': [[10], ['คงระยะฉากและระยะห่างสลิตไว้ ระยะห่างแถบจึงแปรตามความยาวคลื่น', 'With the screen distance and slit separation fixed, fringe spacing is proportional to wavelength.'], math`
\frac{\Delta x_2}{\Delta x_1} &\approx \frac{\lambda_2}{\lambda_1}
 &\approx \frac{600\;\mathrm{nm}}{450\;\mathrm{nm}}
 &\approx \frac43`, ['ระยะห่างเพิ่มเป็นประมาณ 4/3 เท่าของเดิม', 'The fringe spacing becomes about four thirds of its original value.']],
  'problem-6-2': [[10], ['คงสีแสงและระยะฉากไว้ ระยะห่างแถบแปรผกผันกับระยะห่างสลิต', 'With wavelength and screen distance fixed, fringe spacing is inversely proportional to slit separation.'], math`
\frac{\Delta x_2}{\Delta x_1} &\approx \frac{d_1}{d_2}
 &\approx \frac{d_1}{2d_1}
 &\approx \frac12`, ['เพิ่มระยะห่างสลิตเป็นสองเท่า ระยะห่างแถบเหลือประมาณครึ่งหนึ่ง', 'Doubling the slit separation approximately halves the fringe spacing.']],
  'problem-6-3': [[7,10], ['ใช้แถบอันดับเดิม สีเดิม และสลิตชุดเดิม ระยะจากกลางจึงแปรตามระยะฉากในกรณีมุมเล็ก', 'For the same order, wavelength and slits, the distance from the centre is proportional to the screen distance at small angles.'], math`
\frac{|x_{\mathrm B,1}^{(2)}|}{|x_{\mathrm B,1}^{(1)}|} &\approx \frac{L_2}{L_1}
L_1\frac{|x_{\mathrm B,1}^{(2)}|}{|x_{\mathrm B,1}^{(1)}|} &\approx L_2
L_2 &\approx L_1\frac{6.0\;\mathrm{mm}}{4.0\;\mathrm{mm}}
 &\approx (0.80\;\mathrm m)(1.5)
 &\approx 1.2\;\mathrm m`, ['วางฉากห่างจากสลิตประมาณ 1.2 m', 'Place the screen about 1.2 m from the slits.']],
  'problem-7-1': [[], [], '', ['กว้างขึ้น จาก 5.4 mm ที่ระยะฉาก 1.0 m เป็น 10.5 mm ที่ระยะฉาก 2.0 m', 'It widens from 5.4 mm at a screen distance of 1.0 m to 10.5 mm at 2.0 m.']],
  'problem-7-2': [[10,15], ['แสงและสลิตเดิมทำให้ความกว้างแถบสว่างกลางแปรตามระยะฉากโดยประมาณ ใช้ 5.4 mm เป็นค่าตั้งต้น', 'With the same light and slits, the central width is approximately proportional to screen distance. Start with the measured 5.4 mm.'], math`
W_{0,2} &\approx W_{0,1}\frac{L_2}{L_1}
 &\approx (5.4\;\mathrm{mm})\frac{2.0\;\mathrm m}{1.0\;\mathrm m}
 &\approx 10.8\;\mathrm{mm}
\Delta W &\approx (10.8-10.5)\;\mathrm{mm}
 &\approx 0.3\;\mathrm{mm}`, ['ทำนายได้ 10.8 mm สูงกว่าค่าที่วัด 0.3 mm', 'The prediction is 10.8 mm, 0.3 mm above the measurement.']],
  'problem-7-3': [[9,15], ['ใช้ความกว้างแถบสว่างกลางแทนระยะห่างแถบโดยประมาณ แล้วใช้ค่าจากแถวที่ฉากห่าง 2.0 m', 'Use the central width as an estimate of the fringe spacing and take the measurements from the 2.0 m row.'], math`
W_0 &\approx \frac{\lambda L}{d}
dW_0 &\approx \lambda L
\lambda &\approx \frac{dW_0}{L}
 &\approx \frac{(100\times10^{-6}\;\mathrm m)(10.5\times10^{-3}\;\mathrm m)}{2.0\;\mathrm m}
 &\approx 5.25\times10^{-7}\;\mathrm m
 &\approx 525\;\mathrm{nm}`, ['ข้อมูลที่วัดให้ความยาวคลื่นประมาณ 525 nm', 'The measurements give a wavelength of about 525 nm.']],
  'problem-8-1': [[2,4], ['สำหรับแถบสว่างอันดับ 2 ผลต่างทางเดินเป็นสองความยาวคลื่น ใช้สมการฉากไกลเพื่อหาไซน์ แล้วหา θ ด้วยไซน์ผกผัน', 'The second maximum has a path difference of two wavelengths. Use the far-screen equation for the sine, then take the inverse sine.'], math`
d\sin\theta_2 &\approx 2\lambda
\sin\theta_2 &\approx \frac{2\lambda}{d}
 &\approx \frac{2(600\times10^{-9}\;\mathrm m)}{8.0\times10^{-6}\;\mathrm m}
 &\approx 0.150
\theta_2 &\approx \sin^{-1}(0.150)
 &\approx 8.63^\circ`, ['ไซน์ของมุมประมาณ 0.150 มุมจึงประมาณ 8.63°', 'The sine is about 0.150 and the angle is about 8.63°.']],
  'problem-8-2': [[5], ['ใช้ค่าไซน์จากข้อ ก. กับสามเหลี่ยมจริงก่อน แล้วหาค่ามุมเล็กจากสัดส่วนระยะบนฉากกับระยะฉาก', 'Use the sine from part A with the exact screen geometry, then calculate the small-angle estimate for comparison.'], math`
\sin\theta_2 &= \frac{|x|}{\sqrt{x^2+L^2}}
\sin^2\theta_2\,(x^2+L^2) &= x^2
L^2\sin^2\theta_2 &= x^2(1-\sin^2\theta_2)
|x| &= \frac{L\sin\theta_2}{\sqrt{1-\sin^2\theta_2}}
 &\approx \frac{(0.500\;\mathrm m)(0.150)}{\sqrt{1-0.150^2}}
 &\approx 75.9\;\mathrm{mm}
|x|_{\mathrm{small}} &\approx L\sin\theta_2
 &\approx (0.500\;\mathrm m)(0.150)
 &\approx 75.0\;\mathrm{mm}`, ['ค่าประมาณมุมเล็กต่ำกว่าค่าจากสามเหลี่ยมจริงประมาณ 0.9 mm หรือ 1.1% เมื่อเทียบกับค่าที่ไม่ปัดระหว่างคำนวณ', 'The small-angle estimate is about 0.9 mm lower, or 1.1% using the unrounded values.']],
  'problem-9-1': [[1,6], ['ใช้ความต่างเฟสหา Δr ก่อน แล้วจัดรูปสมการมุมเล็กย้อนหาระยะห่างสลิต', 'Use the phase difference to find the path difference. Then rearrange the small-angle equation for the slit separation.'], math`
\Delta\phi &= 2\pi\frac{\Delta r}{\lambda}
\Delta r &= \frac{\lambda\Delta\phi}{2\pi}
 &= (500\;\mathrm{nm})\frac{6\pi}{2\pi}
 &= 1500\;\mathrm{nm}
\Delta r &\approx \frac{d|x|}{L}
\Delta rL &\approx d|x|
d &\approx \frac{\Delta r L}{|x|}
 &\approx \frac{(1500\times10^{-9}\;\mathrm m)(1.20\;\mathrm m)}{15.0\times10^{-3}\;\mathrm m}
 &\approx 1.20\times10^{-4}\;\mathrm m
 &\approx 120\;\mu\mathrm m`, ['สลิตอยู่ห่างกันประมาณ 120 µm', 'The slits are approximately 120 µm apart.']],
  'problem-9-2': [[8,14], ['แถบมืดทั้งสองอยู่ด้านเดียวกัน ให้หาพิกัดจากแนวกลางแล้วลบกัน', 'The minima are on the same side. Find their distances from the centre and subtract.'], math`
s &\approx \frac{\lambda L}{d}
 &\approx \frac{(600\times10^{-9}\;\mathrm m)(1.0\;\mathrm m)}{150\times10^{-6}\;\mathrm m}
 &\approx 4.0\;\mathrm{mm}
x_{\mathrm D,1} &\approx (1-\tfrac12)s
 &\approx 2.0\;\mathrm{mm}
x_{\mathrm D,2} &\approx (2-\tfrac12)s
 &\approx 6.0\;\mathrm{mm}
D &\approx (6.0-2.0)\;\mathrm{mm}
 &\approx 4.0\;\mathrm{mm}`, ['แถบมืดทั้งสองห่างกันประมาณ 4.0 mm', 'The two minima are about 4.0 mm apart.']],
  'problem-9-3': [[2,4], ['ที่แถบสว่างอันดับ 3 ผลต่างทางเดินเป็นสามความยาวคลื่น ใช้ไซน์ของมุมที่โจทย์ให้', 'At the third maximum, the path difference is three wavelengths. Use the given sine directly.'], math`
d\sin\theta_3 &\approx 3\lambda
\lambda &\approx \frac{d\sin\theta_3}{3}
 &\approx \frac{(150\;\mu\mathrm m)(0.012)}{3}
 &\approx 0.600\;\mu\mathrm m
 &\approx 600\;\mathrm{nm}`, ['ความยาวคลื่นประมาณ 600 nm', 'The wavelength is approximately 600 nm.']],
  'five-fringes': [[13,14], ['ปักขีดไว้ห้าจุด หาความยาวจากขีดแรกถึงขีดสุดท้าย แล้วแบ่งเป็นสี่ช่วงที่เท่ากัน', 'Mark five centres. Find the span from the first to the last and divide it into four equal intervals.'], math`
D &= (3.2-1.2)\;\mathrm{cm}
 &= 2.0\;\mathrm{cm}
\Delta x &= \frac{2.0\;\mathrm{cm}}{4}
 &= 0.50\;\mathrm{cm}`, ['ขีดอยู่ที่ 1.2, 1.7, 2.2, 2.7 และ 3.2 cm ระยะเฉลี่ยหนึ่งช่วงคือ 0.50 cm', 'The marks are at 1.2, 1.7, 2.2, 2.7 and 3.2 cm. The mean spacing is 0.50 cm.']],
  'single-data': [[17], ['ภาพแสดงว่าแถบกลางของช่อง 50 µm กว้างกว่า เมื่อคงเลเซอร์กับระยะฉากไว้ ความกว้างแถบกลางแปรผกผันกับความกว้างช่องในกรณีมุมเล็ก', 'The photograph shows a wider central fringe for the 50 µm slit. With laser and screen distance fixed, the central width is inversely proportional to slit width at small angles.'], math`
\frac{W_{0,50}}{W_{0,100}} &\approx \frac{a_{100}}{a_{50}}
 &\approx \frac{100\;\mu\mathrm m}{50\;\mu\mathrm m}
 &\approx 2
W_{0,50} &\approx 2(10.0\;\mathrm{mm})
 &\approx 20.0\;\mathrm{mm}`, ['ช่อง 50 µm ให้แถบสว่างกลางกว้างประมาณ 20.0 mm ตามแนวโน้มที่เห็นในภาพ', 'The 50 µm slit gives a central width of about 20.0 mm, consistent with the photograph.']],
  'single-width': [[16,17], ['หามุมของแถบมืดอันดับ 1 ก่อน ขอบแถบสว่างกลางอยู่สมมาตรสองข้าง จึงคิดมุมและระยะเต็มเป็นสองเท่าของค่าข้างเดียว', 'Find the first minimum. The two edges of the central maximum are symmetric, so double the one-sided angle and distance.'], math`
a\sin\theta_1 &= \lambda
\sin\theta_1 &= \frac{\lambda}{a}
 &= \frac{500\times10^{-9}\;\mathrm m}{125\times10^{-6}\;\mathrm m}
 &= 0.00400
\theta_1 &\approx 0.229^\circ
\Omega &= 2\theta_1
 &\approx 0.458^\circ
W_0 &\approx \frac{2\lambda L}{a}
 &\approx 2(1.00\;\mathrm m)(0.00400)
 &\approx 8.00\;\mathrm{mm}`, ['มุมมืดแรกประมาณ 0.229° ความกว้างเชิงมุมประมาณ 0.458° และความกว้างบนฉากประมาณ 8.00 mm', 'The first dark angle is about 0.229°, the angular width about 0.458°, and the screen width about 8.00 mm.']],
  'match-minima': [[3,4,16], ['ตำแหน่งเดียวกันบนฉากเดิมให้มุมเดียวกัน เขียนเงื่อนไขมืดของแต่ละระบบ แล้วหารสมการเพื่อตัดไซน์และความยาวคลื่น', 'The same position on the same screen gives the same angle. Write each minimum condition, then divide to cancel the sine and wavelength.'], math`
d\sin\theta &\approx (2-\tfrac12)\lambda
a\sin\theta &= \lambda
\frac{d}{a} &\approx \frac32
a &\approx \frac{2(180\;\mu\mathrm m)}{3}
 &\approx 120\;\mu\mathrm m`, ['ช่องสลิตเดี่ยวกว้างประมาณ 120 µm', 'The single slit is about 120 µm wide.']],
  'grating-scale': [[5,14,18,19], ['ใช้จุดกึ่งกลางระหว่างแถบคู่สมมาตรเป็นแนวกลาง หาไซน์จากสามเหลี่ยมจริง แล้วใช้ระยะห่างช่องกับแถบสว่างอันดับ 1', 'Locate the midpoint of the two symmetric fringes. Use the exact triangle for the sine, then use the grating spacing and first-order condition.'], math`
x_{\mathrm{centre}} &= \frac{23.0+83.0}{2}\;\mathrm{cm}
 &= 53.0\;\mathrm{cm}
|x_1| &= (83.0-53.0)\;\mathrm{cm}
 &= 0.300\;\mathrm m
\sin\theta_1 &= \frac{0.300}{\sqrt{0.300^2+1.20^2}}
 &\approx 0.2425
d &= \frac{1\;\mathrm{mm}}{400}
 &= 2.50\;\mu\mathrm m
d\sin\theta_1 &= \lambda
\lambda &= d\sin\theta_1
 &\approx (2.50\;\mu\mathrm m)(0.2425)
 &\approx 606\;\mathrm{nm}`, ['แนวกลางอยู่ที่ 53.0 cm ระยะข้างเดียว 30.0 cm และความยาวคลื่นประมาณ 606 nm', 'The centre is at 53.0 cm, the one-sided distance is 30.0 cm, and the wavelength is about 606 nm.']],
  'grating-count': [[19,20], ['แถบสว่างบนฉากด้านหน้าต้องมีมุมน้อยกว่า 90° ลองตรวจอันดับ 3 ด้วยสมการเกรตติง', 'A maximum must be at an angle below 90° to reach the forward screen. Test the third order using the grating equation.'], math`
d\sin\theta_3 &= 3\lambda
\sin\theta_3 &= \frac{3\lambda}{d}
 &= \frac{3(d/3)}{d}
 &= 1
\theta_3 &= 90^\circ
N_{\mathrm{bright}} &= 2+1+2
 &= 5`, ['อันดับ 3 วิ่งขนานฉาก อันดับสูงสุดที่ตกบนฉากคือ 2 รวมซ้าย กลาง และขวาได้ 5 แถบ', 'The third order runs parallel to the screen. Order 2 is the highest on the screen, with five fringes including the centre.']],
  spectrum: [[18,19,20], ['หาค่า d ก่อน แสงที่มีความยาวคลื่นมากที่สุดถึงขีดจำกัดก่อน ส่วนสีที่ซ้อนกันใช้ค่า d และมุมเดียวกัน', 'Find the spacing first. The longest wavelength reaches the order limit first. Coincident colours have the same grating spacing and angle.'], math`
d &= \frac{1\;\mathrm{mm}}{500}
 &= 2000\;\mathrm{nm}
m &< \frac{2000\;\mathrm{nm}}{680\;\mathrm{nm}}
\frac{2000}{680} &\approx 2.94
3\lambda &= 2(630\;\mathrm{nm})
\lambda &= \frac{2(630\;\mathrm{nm})}{3}
 &= 420\;\mathrm{nm}`, ['เห็นครบช่วงถึงอันดับ 2 และแสง 630 nm อันดับ 2 ซ้อนกับแสง 420 nm อันดับ 3', 'The full spectrum appears through order 2. The 630 nm second order overlaps the 420 nm third order.']],
  'practice-ipst-10-2-2c': [[], [], '', ['ตามสมการ (9) ระยะห่างเท่าเดิม เพราะความยาวคลื่น ระยะฉาก และระยะห่างสลิตคงเดิม แถบสว่างขึ้น แต่ตำแหน่งกึ่งกลางยังเท่าเดิม', 'Equation (9) gives the same spacing because wavelength, screen distance and slit separation stay fixed. The fringes brighten and their centres stay in place.']],
  'common-2564-11': [[3,4,16], ['แถบมืดแรกอยู่ที่ตำแหน่งเดียวกันบนฉากเดิม จึงใช้มุมเดียวกัน เขียนเงื่อนไขมืดของสลิตคู่และสลิตเดี่ยวแยกกัน แล้วหารสมการ', 'The first minima occur at the same position on the same screen, so the angles match. Write each minimum condition and divide.'], math`
d\sin\theta &\approx \frac{\lambda}{2}
a\sin\theta &= \lambda
\frac{a}{d} &\approx 2
a &\approx 2(0.050\;\mathrm{mm})
 &\approx 0.100\;\mathrm{mm}
 &\approx 1.0\times10^{-4}\;\mathrm m`, ['สลิตเดี่ยวกว้างประมาณ 1.0 × 10⁻⁴ m ตอบตัวเลือก 1', 'The single slit is about 1.0 × 10⁻⁴ m wide. Choose option 1.']],
  'alevel-2567-11': [[18,19,20], ['เปลี่ยนจำนวนช่องต่อเซนติเมตรเป็นระยะห่างช่อง แล้วหาอันดับเต็มสูงสุดที่มุมยังน้อยกว่า 90°', 'Find the slit separation. The highest order has an angle below 90°.'], math`
d &= \frac{1\;\mathrm{cm}}{4000}
 &= 2.50\;\mu\mathrm m
m\lambda &< d
m &< \frac{d}{\lambda}
m &< \frac{2.50\;\mu\mathrm m}{0.550\;\mu\mathrm m}
\frac{2.50}{0.550} &\approx 4.55`, ['อันดับสูงสุดคือ 4 เพราะอันดับ 5 ต้องใช้ค่าไซน์มากกว่า 1 ตอบตัวเลือก 3', 'The highest order is 4. Order 5 would require a sine above 1. Choose option 3.']],
  'alevel-2568-8': [[18,19,20], ['หาระยะห่างช่อง แล้วตรวจอันดับสูงสุดที่ตกบนฉาก ให้นับแถบกลางร่วมกับแถบสมมาตรทั้งสองด้าน', 'Find the highest order, then count the fringes on both sides and the centre.'], math`
d &= \frac{1\;\mathrm{cm}}{2500}
 &= 4.0\;\mu\mathrm m
m\lambda &< d
m &< \frac{d}{\lambda}
m &< \frac{4.0\;\mu\mathrm m}{0.720\;\mu\mathrm m}
\frac{4.0}{0.720} &\approx 5.56
N_{\mathrm{bright}} &= 5+1+5
 &= 11`, ['อันดับสูงสุดคือ 5 รวมได้ 11 แถบ ตอบตัวเลือก 5 ตามเฉลยทางการ', 'The highest order is 5, giving 11 fringes. The official key is option 5.']],
  'alevel-2569-27': [[5,14,18,19], ['อ่านหัวลูกศรในรูปให้ครบ ระยะ x คร่อมแถบสว่างอันดับ 2 ทั้งสองฝั่ง หาค่าข้างเดียวด้วยการประมาณมุมเล็กตามแนวเฉลยทางการ แล้วคูณสอง', 'Read both ends of the arrow. It spans the second-order maxima on opposite sides. Find the one-sided distance with the small-angle approximation used for the keyed answer, then double it.'], math`
d &= \frac{1\;\mathrm{cm}}{1000}
 &= 1.00\times10^{-5}\;\mathrm m
d\sin\theta_2 &= 2\lambda
\sin\theta_2 &= \frac{2\lambda}{d}
 &= \frac{2(600\times10^{-9}\;\mathrm m)}{1.00\times10^{-5}\;\mathrm m}
 &= 0.120
\sin\theta_2 &\approx \frac{|x_2|}{L}
|x_2| &\approx L\sin\theta_2
 &\approx (1.00\;\mathrm m)(0.120)
 &\approx 12.0\;\mathrm{cm}
x &\approx 2|x_2|
 &\approx 24.0\;\mathrm{cm}`, ['คำตอบตามเฉลยทางการคือ 24.00 cm เมื่อใช้สามเหลี่ยมจริงจากสมการ (5) จะได้ประมาณ 24.17 cm', 'The official answer is 24.00 cm. The exact triangle from equation (5) gives about 24.17 cm.']],
  'common-2556-14': [[18,19,20], ['หารระยะบนแผ่นด้วยจำนวนช่องเพื่อหา d แล้วตรวจอันดับเต็มที่เป็นไปได้บนฉาก', 'Divide the given length by the number of slits to obtain the separation, then test the possible integer orders.'], math`
d &= \frac{2.5\;\mathrm{cm}}{25000}
 &= 1.0\;\mu\mathrm m
m &< \frac{1.0\;\mu\mathrm m}{0.600\;\mu\mathrm m}
\frac{1.0}{0.600} &\approx 1.67
N_{\mathrm{bright}} &= 1+1+1
 &= 3`, ['มีอันดับ 1 ซ้ายและขวากับจุดกลาง รวม 3 จุด ตอบตัวเลือก 3', 'There is a first-order spot on each side and one central spot, for a total of three. Choose option 3.']],
  'common-2565-13-archive': [[5,14,19], ['อ่านสเกลจากแนวกลางถึงกึ่งกลางแถบอันดับ 1 เพื่อหาไซน์ของมุม แล้วใช้สมการเกรตติงตรวจทีละข้อความ', 'Read the one-sided displacement from the ruler. Find the sine from the screen geometry, then use the grating equation to test each statement.'], math`
|x_1| &= (63-50)\;\mathrm{cm}
 &= 0.13\;\mathrm m
\sin\theta_1 &= \frac{0.13}{\sqrt{0.13^2+1.00^2}}
 &\approx 0.1289
d\sin\theta_1 &= \lambda
d &= \frac{\lambda}{\sin\theta_1}
 &\approx \frac{650\;\mathrm{nm}}{0.1289}
 &\approx 5.04\;\mu\mathrm m`, ['ก. ถูก ระยะช่องประมาณ 5 µm · ข. ผิด แสงที่สั้นลงให้อันดับเดิมใกล้แนวกลางขึ้น · ค. ถูก เมื่อคงความยาวคลื่นเดิม มุมที่ลดลงบอกว่า d เพิ่มขึ้น ตอบตัวเลือก 4', 'A is true, since the spacing is about 5 µm. B is false, since a shorter wavelength brings the same order closer to the centre. C is true, since at fixed wavelength a smaller angle means a larger slit separation. Choose option 4.']],
};

const examples = {
  'example-1': [[2,3], ['เทียบผลต่างทางเดินกับความยาวคลื่นก่อน จำนวนเต็มคือสว่าง ส่วนจำนวนเต็มบวกครึ่งคือมืด', 'Divide each path difference by the wavelength. Integer multiples give maxima, and half-integer multiples give minima.'], math`
\frac{\Delta r_1}{\lambda} &= \frac{1500\;\mathrm{nm}}{500\;\mathrm{nm}}
 &= 3
\frac{\Delta r_2}{\lambda} &= \frac{1250\;\mathrm{nm}}{500\;\mathrm{nm}}
 &= 2.5
m_{\mathrm D} &= 2.5+\frac12
 &= 3`, ['กรณี 1500 nm สว่างอันดับ 3 และกรณี 1250 nm มืดอันดับ 3', 'The 1500 nm case is the third maximum, and the 1250 nm case is the third minimum.']],
  'example-2': [[1], ['ลบระยะทางก่อน แล้วคูณจำนวนรอบด้วย 2π เพื่อหาความต่างเฟสสะสม', 'Subtract the paths, then multiply the number of cycles by 2π to obtain the accumulated phase difference.'], math`
\Delta r &= (65.60-65.00)\;\mathrm{cm}
 &= 6.0\times10^{-3}\;\mathrm m
\Delta\phi &= 2\pi\frac{\Delta r}{\lambda}
 &= 2\pi\frac{6.0\times10^{-3}\;\mathrm m}{600\times10^{-9}\;\mathrm m}
 &= 20000\pi\;\mathrm{rad}`, ['เฟสสะสมต่างกัน 20000π เรเดียน หรือ 10000 รอบเต็ม จึงมีเฟสเทียบเท่า 0 เรเดียนเมื่อมาถึง', 'The accumulated difference is 20000π rad, or 10000 full cycles, so the waves arrive in phase.']],
  'example-3': [[7], ['ใช้สมการตำแหน่งสว่างอันดับ 2 ในกรณีมุมเล็ก จัดทุกระยะในเศษส่วนเป็นเมตร', 'Use the small-angle position equation for the second maximum. Put all lengths in metres before substituting.'], math`
|x_{\mathrm B,2}| &\approx \frac{2\lambda L}{d}
 &\approx \frac{2(500\times10^{-9}\;\mathrm m)(1.50\;\mathrm m)}{0.25\times10^{-3}\;\mathrm m}
 &\approx 6.0\;\mathrm{mm}`, ['แถบสว่างอันดับ 2 อยู่ประมาณ ±6.0 mm จากแนวกลาง และอัตราส่วนระยะข้างเดียวต่อระยะฉากประมาณ 0.004 ซึ่งสอดคล้องกับมุมเล็ก', 'The second maxima are at approximately ±6.0 mm. The one-sided distance is about 0.004 of the screen distance, consistent with a small angle.']],
  'example-4': [[2,3,4,6], ['หาผลต่างทางเดินจากตำแหน่ง แล้วเทียบกับ λ ถ้าโจทย์ให้มุม ใช้ไซน์ของมุมหาผลต่างทางเดินได้โดยตรง', 'Find the path difference from the position and compare it with the wavelength. If an angle is given, use its sine directly.'], math`
\Delta r &\approx \frac{d|x|}{L}
 &\approx \frac{(0.20\times10^{-3}\;\mathrm m)(4.5\times10^{-3}\;\mathrm m)}{1.0\;\mathrm m}
 &\approx 900\;\mathrm{nm}
m_{\mathrm D} &\approx \frac{900\;\mathrm{nm}}{600\;\mathrm{nm}}+\frac12
 &\approx 2
\Delta r &\approx d|\sin\theta|
m_{\mathrm D} &\approx \frac{d|\sin\theta|}{\lambda}+\frac12`, ['เป็นแถบมืดอันดับ 2 ถ้าใช้มุมที่มีไซน์ประมาณ 0.0045 จะได้อันดับเดียวกัน', 'This is the second minimum. Using an angle with sine about 0.0045 gives the same order.']],
  'example-5': [[13,14], ['อ่านจากกึ่งกลางแถบแรกถึงแถบสุดท้าย แถบสว่าง 6 แถบคร่อม 5 ช่วง', 'Read from the first centre to the last. Six fringes span five gaps.'], math`
D &= (27.5-12.5)\;\mathrm{mm}
 &= 15.0\;\mathrm{mm}
\Delta x &= \frac{15.0\;\mathrm{mm}}{5}
 &= 3.0\;\mathrm{mm}`, ['แถบสว่างติดกันห่าง 3.0 mm ส่วนแถบสว่างกับแถบมืดข้างเคียงห่างประมาณ 1.5 mm', 'Adjacent bright fringes are 3.0 mm apart. A neighbouring bright and dark fringe are about 1.5 mm apart.']],
  'example-6': [[9,13], ['อันดับ 1 ถึง 4 มีสามช่วง หาความกว้างหนึ่งช่วงก่อน แล้วจัดรูปเพื่อหา λ', 'Orders 1 through 4 span three intervals. Find one interval first, then rearrange for the wavelength.'], math`
\Delta x &= \frac{9.0\;\mathrm{mm}}{4-1}
 &= 3.0\;\mathrm{mm}
\Delta x &\approx \frac{\lambda L}{d}
d\Delta x &\approx \lambda L
\lambda &\approx \frac{d\Delta x}{L}
 &\approx \frac{(0.30\times10^{-3}\;\mathrm m)(3.0\times10^{-3}\;\mathrm m)}{1.50\;\mathrm m}
 &\approx 6.0\times10^{-7}\;\mathrm m
 &\approx 600\;\mathrm{nm}`, ['ความยาวคลื่นประมาณ 600 nm', 'The wavelength is approximately 600 nm.']],
  'example-7': [[1,6], ['เฟสสะสม 4π เรเดียนเท่ากับสองรอบ จึงใช้ผลต่างทางเดินสองความยาวคลื่นไปหาระยะสลิต', 'An accumulated phase of 4π radians corresponds to two wavelengths of path difference. Use that to find the slit separation.'], math`
\Delta\phi &= 2\pi\frac{\Delta r}{\lambda}
\Delta r &= \frac{\lambda\Delta\phi}{2\pi}
 &= 2(550\;\mathrm{nm})
 &= 1.10\times10^{-6}\;\mathrm m
\Delta r &\approx \frac{d|x|}{L}
\Delta rL &\approx d|x|
d &\approx \frac{\Delta rL}{|x|}
 &\approx \frac{(1.10\times10^{-6}\;\mathrm m)(1.0\;\mathrm m)}{1.1\times10^{-2}\;\mathrm m}
 &\approx 0.10\;\mathrm{mm}`, ['สลิตห่างกันประมาณ 0.10 mm', 'The slits are approximately 0.10 mm apart.']],
  'example-8': [[12], ['ในตัวกลางเดิม ความถี่เพิ่มขึ้นทำให้ความยาวคลื่นลดลง จึงใช้ทั้งตัวคูณระยะฉาก ตัวหารระยะสลิต และตัวหารความถี่', 'In the same medium, increasing frequency reduces wavelength. Include the screen-distance factor and divide by the slit-separation and frequency factors.'], math`
\frac{\Delta x_2}{\Delta x_1} &\approx \frac{f_1}{f_2}\frac{L_2}{L_1}\frac{d_1}{d_2}
 &\approx \frac{1.5}{(1.2)(1.25)}
 &\approx 1`, ['ระยะห่างแถบคงเดิมตามแบบจำลองมุมเล็ก', 'The fringe spacing stays the same in the small-angle model.']],
  'example-9': [[10], ['คงระยะห่างสลิตไว้ กำหนดให้อัตราส่วนระยะห่างแถบใหม่ต่อเดิมเป็น 2 แล้วแก้หาอัตราส่วนระยะฉาก', 'Keep slit spacing fixed. Set the new-to-old fringe-spacing ratio to two and solve for the screen-distance ratio.'], math`
\frac{\Delta x_2}{\Delta x_1} &\approx \frac{\lambda_2}{\lambda_1}\frac{L_2}{L_1}
2 &\approx (0.80)\frac{L_2}{L_1}
\frac{L_2}{L_1} &\approx \frac{2}{0.80}
 &\approx 2.5`, ['เพิ่มระยะฉากเป็นประมาณ 2.5 เท่าของเดิม', 'Increase the screen distance to about 2.5 times its original value.']],
  'example-10': [[2,3,4], ['สองแถบซ้อนกันที่พิกัดเดียวกัน จึงใช้ผลต่างทางเดินเท่ากัน เขียนเงื่อนไขมืดอันดับ 3 ของสีแรกและสว่างอันดับ 2 ของสีที่สอง', 'Coincident fringes have the same path difference. Set the third-minimum condition for the first colour equal to the second-maximum condition for the second.'], math`
(3-\tfrac12)\lambda_1 &= 2\lambda_2
\frac{\lambda_1}{\lambda_2} &= \frac{2}{2.5}
 &= \frac45`, ['ความยาวคลื่นสีแรกต่อสีที่สองเป็น 4 ต่อ 5', 'The first-to-second wavelength ratio is 4 to 5.']],
  'example-11': [[7,8,14], ['กำหนดแนวกลางเป็นศูนย์ ขวาเป็นบวก ซ้ายเป็นลบ แล้วใช้ค่าสัมบูรณ์ของผลต่างพิกัด ระยะข้างเดียวของสว่างอันดับ 1 มืดอันดับ 2 และสว่างอันดับ 3 คือ 4.0, 6.0 และ 12 mm ตามลำดับ', 'Set the centre to zero, right to positive and left to negative. Use the absolute difference between positions. The first bright, second dark and third bright fringes are 4.0, 6.0 and 12 mm from the centre.'], math`
D &= |x_2-x_1|
D_1 &= |6.0-4.0|\;\mathrm{mm}
 &= 2.0\;\mathrm{mm}
D_2 &= |6.0-(-4.0)|\;\mathrm{mm}
 &= 10\;\mathrm{mm}
D_3 &= |12-(-12)|\;\mathrm{mm}
 &= 24\;\mathrm{mm}`, ['ด้านเดียวกันห่าง 2.0 mm คนละด้านห่าง 10 mm และสว่างอันดับ 3 ซ้าย–ขวาห่าง 24 mm', 'The same-side separation is 2.0 mm, the opposite-side separation is 10 mm, and the two third maxima are 24 mm apart.']],
  'example-12': [[2,4,5], ['ใช้เงื่อนไขแถบสว่างอันดับ 2 หาไซน์ของมุมก่อน แล้วจัดรูปสามเหลี่ยมจริงเพื่อหาระยะบนฉาก', 'Use the second-maximum condition to find the sine. Rearrange the exact triangle equation for the screen position.'], math`
d\sin\theta_2 &\approx 2\lambda
\sin\theta_2 &\approx \frac{2(600\;\mathrm{nm})}{8000\;\mathrm{nm}}
 &\approx 0.150
\theta_2 &\approx 8.63^\circ
|x_2| &= \frac{L\sin\theta_2}{\sqrt{1-\sin^2\theta_2}}
 &\approx \frac{(0.50\;\mathrm m)(0.150)}{\sqrt{1-0.150^2}}
 &\approx 75.9\;\mathrm{mm}`, ['สามเหลี่ยมจริงให้ตำแหน่งประมาณ ±75.9 mm จากแนวกลาง ค่ามุมเล็กให้ประมาณ ±75.0 mm', 'The exact triangle gives approximately ±75.9 mm. The small-angle estimate is approximately ±75.0 mm.']],
  'single-examples-1': [[5,16,17], ['หามุมมืดแรกจากความกว้างช่อง แล้วใช้ฉากห่าง 2.00 m หาระยะข้างเดียวและความกว้างเต็ม', 'Find the first dark angle from the slit width. Use the 2.00 m screen distance to find the one-sided and full widths.'], math`
a\sin\theta_1 &= \lambda
\sin\theta_1 &= \frac{\lambda}{a}
\sin\theta_1 &= \frac{600\times10^{-9}\;\mathrm m}{150\times10^{-6}\;\mathrm m}
 &= 0.00400
\theta_1 &\approx 0.229^\circ
|x_1| &\approx (2.00\;\mathrm m)(0.00400)
 &\approx 8.00\;\mathrm{mm}
W_0 &= 2|x_1|
 &\approx 16.0\;\mathrm{mm}`, ['มุมมืดแรกประมาณ 0.229° ระยะข้างเดียว 8.00 mm และแถบกลางกว้างประมาณ 16.0 mm', 'The first dark angle is approximately 0.229°, the one-sided distance is 8.00 mm and the full width is approximately 16.0 mm.']],
  'single-examples-2': [[5,16,17], ['12.0 mm คร่อมขอบแถบกลางทั้งสองด้าน แบ่งครึ่งก่อน แล้วใช้สมการมืดอันดับ 1 ในกรณีมุมเล็ก', 'The 12.0 mm spans both edges. Halve this distance first, then use the first-minimum condition at small angles.'], math`
|x_1| &= \frac{12.0\;\mathrm{mm}}{2}
 &= 6.00\;\mathrm{mm}
\frac{|x_1|}{L} &= 0.00400
a\sin\theta_1 &= \lambda
a\frac{|x_1|}{L} &\approx \lambda
a &\approx \frac{\lambda L}{|x_1|}
 &\approx \frac{(500\times10^{-9}\;\mathrm m)(1.50\;\mathrm m)}{6.00\times10^{-3}\;\mathrm m}
 &\approx 125\;\mu\mathrm m`, ['ช่องสลิตกว้างประมาณ 125 µm', 'The slit is approximately 125 µm wide.']],
  'single-width-example-1': [[16,17], ['แถบสว่างกลางมีแถบมืดอันดับ 1 เป็นขอบทั้งสองข้าง จึงเริ่มจากหา θ₁', 'The first minima bound the central maximum on both sides. Begin by finding their angle.'], math`
a\sin\theta_1 &= \lambda
\sin\theta_1 &= \frac{500\times10^{-9}\;\mathrm m}{5.00\times10^{-6}\;\mathrm m}
 &= 0.100
\theta_1 &\approx 5.74^\circ
\Omega &= 2\theta_1
 &\approx 11.5^\circ
W_0 &\approx 2(0.80\;\mathrm m)(0.100)
 &\approx 0.16\;\mathrm m`, ['ความกว้างเชิงมุมประมาณ 11.5° และความกว้างบนฉากประมาณ 0.16 m', 'The angular width is about 11.5°, and the screen width about 0.16 m.']],
  'grating-laser-1': [[5,18,19,20], ['แปลงจำนวนช่องต่อมิลลิเมตรเป็น d จากนั้นหามุมและตำแหน่งอันดับ 1 อันดับที่จะตกบนฉากต้องมีไซน์ต่ำกว่า 1', 'Convert lines per millimetre to slit spacing, then find the first-order angle and position. An order reaching the screen must have a sine below 1.'], math`
d &= \frac{1\;\mathrm{mm}}{500}
 &= 2.00\;\mu\mathrm m
\sin\theta_1 &= \frac{600\;\mathrm{nm}}{2000\;\mathrm{nm}}
 &= 0.300
\theta_1 &\approx 17.46^\circ
|x_1| &= \frac{(1.00\;\mathrm m)(0.300)}{\sqrt{1-0.300^2}}
 &\approx 31.4\;\mathrm{cm}
\frac{4\lambda}{d} &= 1.20`, ['แถบอันดับ 1 ทำมุมประมาณ 17.46° และห่างจากกลาง 31.4 cm อันดับ 4 เกิดไม่ได้ อันดับสูงสุดคือ 3 รวมได้ 7 แถบเมื่อฉากกว้างพอ', 'The first order is at about 17.46° and 31.4 cm from the centre. Order 4 is impossible. Order 3 is the highest, giving seven maxima on a wide enough screen.']],
  'grating-laser-2': [[5,14,18,19], ['ลบพิกัดแนวกลางจากพิกัดอันดับ 1 ก่อน แล้วใช้สามเหลี่ยมจริงหาไซน์และใช้สมการเกรตติงหา λ', 'Subtract the centre reading from the first-order reading, use the exact triangle for the sine, then find the wavelength.'], math`
|x_1| &= (70.0-50.0)\;\mathrm{cm}
 &= 0.200\;\mathrm m
\sin\theta_1 &= \frac{0.200}{\sqrt{0.200^2+1.00^2}}
 &\approx 0.1961
d &= \frac{1\;\mathrm{mm}}{300}
 &\approx 3.33\;\mu\mathrm m
d\sin\theta_1 &= \lambda
\lambda &= d\sin\theta_1
 &\approx 654\;\mathrm{nm}`, ['ความยาวคลื่นประมาณ 654 nm', 'The wavelength is approximately 654 nm.']],
  'grating-spectrum-1': [[5,14,18,19,20], ['ตรวจอันดับด้วยขอบช่วงที่ยาวที่สุดก่อน แล้วหาตำแหน่งของ 400 และ 700 nm ในอันดับ 1 ความกว้างคือผลต่างของตำแหน่งทั้งสอง', 'Test the longest wavelength for the order limit. Find the first-order positions at 400 and 700 nm and subtract them for the width.'], math`
d &= \frac{1\;\mathrm{mm}}{500}
 &= 2000\;\mathrm{nm}
m &< \frac{2000\;\mathrm{nm}}{700\;\mathrm{nm}}
\frac{2000}{700} &\approx 2.86
\sin\theta_{400} &= \frac{400}{2000}
 &= 0.200
\sin\theta_{700} &= \frac{700}{2000}
 &= 0.350
|x_{400}| &= \frac{(1.00\;\mathrm m)(0.200)}{\sqrt{1-0.200^2}}
 &\approx 20.4\;\mathrm{cm}
|x_{700}| &= \frac{(1.00\;\mathrm m)(0.350)}{\sqrt{1-0.350^2}}
 &\approx 37.4\;\mathrm{cm}
D &\approx (37.4-20.4)\;\mathrm{cm}
 &\approx 17.0\;\mathrm{cm}`, ['เห็นครบช่วงถึงอันดับ 2 สเปกตรัมอันดับ 1 ด้านเดียวกว้างประมาณ 17.0 cm', 'The full spectrum appears through order 2. The first-order spectrum is about 17.0 cm wide on one side.']],
  'grating-spectrum-2': [[19], ['ตำแหน่งเดียวกันบนฉากใช้มุมเดียวกัน และเป็นเกรตติงแผ่นเดิม จึงเทียบผลคูณอันดับกับความยาวคลื่นของทั้งสองสี', 'The fringes share the same angle and grating, so equate each order times its wavelength.'], math`
3\lambda &= 2(600\;\mathrm{nm})
\lambda &= \frac{2(600\;\mathrm{nm})}{3}
 &= 400\;\mathrm{nm}`, ['แสงที่ซ้อนกันในอันดับ 3 มีความยาวคลื่น 400 nm', 'The overlapping third-order light has a wavelength of 400 nm.']],
};

export function workedSolution(key, lang, equations) {
  const solution = solutions[key] ?? examples[key];
  if (!solution) return '';
  const [refs, principle, steps, summary] = solution;
  const l = lang === 'en' ? 1 : 0;
  if (!steps) return '<p class="worked-explanation">' + summary[l] + '</p>';
  const evidence = refs.map(n => {
    if (!equations.has(n)) throw Error('Unknown Classroom Note equation ' + n);
    return '<span data-equation-ref="' + n + '">(' + n + ')</span>';
  }).join(', ');
  const lines = steps.trim().split('\n').map(line => line.trim());
  if (lines.some(line => (line.match(/=|\\approx/g) ?? []).length > 1)) {
    throw Error('Use one equation step per line in ' + key);
  }
  // Keep the work left aligned and join each symbolic, substituted and evaluated line.
  const derivation = math`\(\displaystyle\begin{aligned}` +
    lines.join(math`\\`) + math`\end{aligned}\)`;
  return '<div class="worked-solution">' +
    '<p><strong>' + (l ? 'Principle' : 'หลักที่ใช้') + '</strong> ' + principle[l] +
    (evidence ? ' <span class="worked-refs">' + (l ? 'Eq. ' : 'สมการ ') + evidence + '</span>' : '') + '</p>' +
    '<div class="worked-math">' + derivation.replaceAll('<', '&lt;') + '</div>' +
    '<p><strong>' + (l ? 'Conclusion' : 'สรุป') + '</strong> ' + summary[l] + '</p></div>';
}
