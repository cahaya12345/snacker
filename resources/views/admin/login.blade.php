@extends('layouts.admin')

@section('title', 'Login Admin — Waroeng SNACKER')
@section('body_class', 'login-page-body')

@section('content')
    <main class="login-card">
        <div class="login-header">
            <span class="login-logo">
                <img src="{{ asset('images/logo-snacker.png') }}" alt="Logo Waroeng SNACKER">
            </span>
            <span class="eyebrow">Area Pengelola</span>
            <h1>Login Admin SNACKER</h1>
            <p>Masuk untuk mengelola daftar menu, foto makanan, ongkir, pembayaran, dan pesanan masuk.</p>
        </div>

        <form id="page-login-form" method="POST" action="{{ route('admin.login.submit') }}" novalidate>
            @csrf
            <div class="field">
                <label for="login-username">Username atau Email</label>
                <input type="text" id="login-username" name="username" value="{{ old('username') }}" placeholder="Masukkan username atau email" autocomplete="username" required autofocus>
            </div>
            <div class="field">
                <label for="login-password">Kata Sandi</label>
                <input type="password" id="login-password" name="password" placeholder="Masukkan kata sandi" autocomplete="current-password" required>
            </div>
            @if ($errors->any())
                <p class="alert-error" id="page-login-error" role="alert">{{ $errors->first() }}</p>
            @else
                <p class="alert-error" id="page-login-error" role="alert" hidden></p>
            @endif
            <button type="submit" class="btn btn-primary btn-full" id="page-login-submit">Masuk ke Dashboard</button>
        </form>

        <div class="login-footer">
            <a href="{{ route('storefront.index') }}">&larr; Kembali ke Menu Publik SNACKER</a>
        </div>
    </main>
@endsection
