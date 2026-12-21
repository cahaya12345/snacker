@extends('layouts.app')

@section('content')
    @include('partials.header')
    @include('partials.menu-grid')
    @include('partials.footer')
    @include('partials.cart-drawer')
@endsection

@push('scripts')
    <script>
        window.SNACKER_CONFIG = @json($config);
        window.SNACKER_CATEGORIES = @json($categories);
        window.SNACKER_MENU = @json($menuItems);
    </script>
    <script src="{{ asset('js/main.js') }}?v=20261221c"></script></script></script>
@endpush
