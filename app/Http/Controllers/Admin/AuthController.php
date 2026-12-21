<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\DatabaseBootstrapService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

class AuthController extends Controller
{
    public function showLogin(): View|RedirectResponse
    {
        DatabaseBootstrapService::ensureInitialized();

        if (Auth::check() && Auth::user()?->is_admin) {
            return redirect()->route('admin.dashboard');
        }

        return view('admin.login');
    }

    public function session(): JsonResponse
    {
        DatabaseBootstrapService::ensureInitialized();

        $user = Auth::user();
        $isAdmin = $user !== null && (bool) $user->is_admin;

        return response()->json([
            'ok' => true,
            'authenticated' => $isAdmin,
            'loggedIn' => $isAdmin,
            'admin' => $isAdmin ? [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
            ] : null,
        ]);
    }

    public function login(Request $request): JsonResponse|RedirectResponse
    {
        DatabaseBootstrapService::ensureInitialized();

        $identifier = trim((string) ($request->input('username') ?: $request->input('email', '')));
        $password = (string) $request->input('password', '');

        if ($identifier === '' || $password === '') {
            $msg = 'Username/email dan kata sandi wajib diisi.';
            if ($request->expectsJson()) {
                return response()->json(['ok' => false, 'message' => $msg], 422);
            }
            return back()->withErrors(['username' => $msg])->withInput(['username' => $identifier]);
        }

        $user = User::query()
            ->where('is_admin', true)
            ->where(function ($query) use ($identifier): void {
                $query->whereRaw('lower(username) = ?', [strtolower($identifier)])
                    ->orWhereRaw('lower(email) = ?', [strtolower($identifier)]);
            })
            ->first();

        if (!$user || !Hash::check($password, (string) $user->password)) {
            $msg = 'Username/email atau kata sandi admin salah.';
            if ($request->expectsJson()) {
                return response()->json(['ok' => false, 'message' => $msg], 401);
            }
            return back()->withErrors(['username' => $msg])->withInput(['username' => $identifier]);
        }

        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        if ($request->expectsJson()) {
            return response()->json([
                'ok' => true,
                'message' => 'Login berhasil.',
                'redirect' => route('admin.dashboard', [], false),
                'csrf_token' => csrf_token(),
                'admin' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'username' => $user->username,
                    'email' => $user->email,
                ],
            ]);
        }

        return redirect()->intended(route('admin.dashboard'));
    }

    public function logout(Request $request): JsonResponse|RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        if ($request->expectsJson()) {
            return response()->json([
                'ok' => true,
                'message' => 'Logout berhasil.',
                'redirect' => route('admin.login', [], false),
            ]);
        }

        return redirect()->route('admin.login');
    }

    public function updateAccount(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'username' => [
                'required',
                'string',
                'max:80',
                Rule::unique('users', 'username')->ignore($user->id),
            ],
            'email' => [
                'required',
                'email',
                'max:150',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'current_password' => ['nullable', 'string'],
            'new_password' => ['nullable', 'string', 'min:6', 'max:120'],
        ]);

        $newPassword = (string) ($validated['new_password'] ?? '');
        if ($newPassword !== '') {
            $currentPassword = (string) ($validated['current_password'] ?? '');
            if (!Hash::check($currentPassword, (string) $user->password)) {
                return response()->json([
                    'ok' => false,
                    'message' => 'Kata sandi saat ini tidak sesuai.',
                ], 401);
            }
            $user->password = $newPassword;
        }

        $user->name = trim($validated['name']);
        $user->username = trim($validated['username']);
        $user->email = trim($validated['email']);
        $user->save();

        return response()->json([
            'ok' => true,
            'message' => $newPassword !== ''
                ? 'Akun & kata sandi admin berhasil diperbarui.'
                : 'Profil akun admin berhasil diperbarui.',
            'admin' => [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
            ],
        ]);
    }
}
