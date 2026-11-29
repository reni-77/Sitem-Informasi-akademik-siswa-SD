# Spesifikasi Keamanan Firestore (`security_spec.md`)

## 1. Data Invariants
1. Setiap dokumen pada koleksi `users/{uid}` hanya boleh memiliki field `nama`, `email`, `peran`, dan `kelasId`. Pengguna non-Admin dilarang keras menetapkan atau mengubah `peran` menjadi `admin` atau `guru`, maupun memindahkan `kelasId` miliknya.
2. Data `kelas/{kelasId}` hanya dapat dibuat, diubah, atau dihapus oleh **Admin**.
3. Data `siswa/{siswaId}` hanya dapat dibuat, diubah, atau dihapus oleh **Admin**, dengan `kelasId` yang benar-benar ada di koleksi `kelas`.
4. **Guru** hanya dapat membaca (`get`/`list`) siswa dari `kelasId` yang sama dengan `users/{guruUid}.kelasId`. Guru ditolak mengakses data siswa kelas lain dan ditolak menambah/mengubah/menghapus data siswa.
5. **Guru** hanya dapat membaca, menambah, dan mengubah `nilai/{nilaiId}` untuk `kelasId` yang diampunya (`guru.kelasId`), dengan `guruId == request.auth.uid`, `skor` berada di rentang `0 <= skor <= 100`, dan `siswaId` merujuk pada dokumen `siswa` yang valid di kelas tersebut.
6. **Siswa** hanya dapat membaca (`get`/`list`) dokumen `users` miliknya sendiri (`uid == request.auth.uid`), dokumen `siswa` miliknya sendiri (`userId == request.auth.uid`), dan dokumen `nilai` miliknya sendiri (`siswaUid == request.auth.uid`). Siswa dilarang keras membuat, mengubah, atau menghapus dokumen apa pun.

## 2. "Dirty Dozen" Payloads (Harus Menghasilkan `PERMISSION_DENIED`)
1. **Unauthenticated Read**: Membaca `/siswa` atau `/nilai` tanpa login (`request.auth == null`).
2. **Self-Role Escalation**: User baru atau siswa mencoba menulis `/users/{uid}` dengan `peran: "admin"`.
3. **Spoofed Admin Email**: Token memiliki email admin tetapi `email_verified: false`.
4. **Shadow Field Injection**: Mengirim field tambahan tak dikenal seperti `isVerified: true` pada `/siswa` atau `/nilai`.
5. **Cross-Class Student Snooping (Guru)**: Guru Kelas 1 mencoba membaca atau `list` `/siswa` dengan `kelasId: "kelas_2"`.
6. **Cross-Class Grade Injection (Guru)**: Guru Kelas 1 mencoba `create` `/nilai` dengan `kelasId: "kelas_2"`.
7. **Out-of-Range Score (>100)**: Guru mencoba menulis `/nilai` dengan `skor: 105`.
8. **Negative Score (<0)**: Guru mencoba menulis `/nilai` dengan `skor: -5`.
9. **Wrong Type Score**: Guru mencoba menulis `/nilai` dengan `skor: "90"` (string, bukan number).
10. **Student Grade Tampering**: Siswa mencoba `create` atau `update` pada `/nilai/{id}` miliknya sendiri.
11. **Student Snooping Sibling Grades**: Siswa A mencoba `get` atau `list` `/nilai` milik Siswa B (`siswaUid != request.auth.uid`).
12. **Resource Poisoning / Invalid ID**: Menulis dokumen dengan ID path > 128 karakter atau karakter ilegal, atau `nama` > 100 karakter.
