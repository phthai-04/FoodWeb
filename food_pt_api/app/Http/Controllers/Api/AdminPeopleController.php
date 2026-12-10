<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AdminAccess;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rules\Password;

class AdminPeopleController extends Controller
{
    public function customers(Request $request)
    {
        $filters = $request->validate(['q' => 'nullable|string|max:100', 'page' => 'sometimes|integer|min:1']);
        return User::where('is_admin', false)->whereNull('admin_role')
            ->when(filled($filters['q'] ?? null), function ($query) use ($filters) {
                $term = '%'.strtr($filters['q'], ['!' => '!!', '%' => '!%', '_' => '!_']).'%';
                $query->where(fn ($match) => $match->whereRaw("name LIKE ? ESCAPE '!'", [$term])
                    ->orWhereRaw("email LIKE ? ESCAPE '!'", [$term])->orWhereRaw("number LIKE ? ESCAPE '!'", [$term]));
            })
            ->select('users.id', 'name', 'email', 'number', 'created_at', 'email_verified_at')
            ->withCount('order')->latest('id')->paginate(15);
    }

    public function staff()
    {
        return User::where('is_admin', true)->orWhere('admin_role', 'disabled')
            ->withCount(['deliveries as delivered_orders_count' => fn ($orders) => $orders->where('fulfillment_status', 'delivered')])
            ->orderBy('name')->get()
            ->map(fn (User $user) => $user->only(['id', 'name', 'email', 'delivered_orders_count'])
                + ['role' => AdminAccess::role($user) ?? 'disabled']);
    }

    public function createStaff(Request $request)
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => strtolower($request->input('email'))]);
        }
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:254|unique:users,email',
            'password' => ['required', 'string', Password::min(12), 'max:72', function ($attribute, $value, $fail) {
                if (is_string($value) && strlen($value) > 72) $fail('Mật khẩu vượt quá độ dài cho phép.');
            }],
            'role' => ['required', Rule::in(AdminAccess::STAFF_ROLES)],
        ]);

        $user = new User(collect($data)->only(['name', 'email', 'password'])->all());
        try {
            $user->forceFill(['is_admin' => true, 'admin_role' => $data['role'], 'email_verified_at' => now()])->save();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => 'Email này đã được sử dụng.']);
        }
        return response()->json($user->only(['id', 'name', 'email']) + ['role' => AdminAccess::role($user)], 201);
    }

    public function updateStaff(Request $request, User $user)
    {
        $data = $request->validate(['role' => ['required', Rule::in([...AdminAccess::STAFF_ROLES, 'disabled'])]]);
        return DB::transaction(function () use ($data, $user) {
            $staff = User::whereKey($user->id)->lockForUpdate()->firstOrFail();
            abort_unless($staff->admin_role && $staff->admin_role !== 'owner', 403, 'Không thể đổi quyền của quản trị chính.');
            $enabled = $data['role'] !== 'disabled';
            $staff->forceFill([
                'is_admin' => $enabled, 'admin_role' => $enabled ? $data['role'] : 'disabled',
            ])->save();
            $staff->tokens()->where('name', 'admin')->delete();
            return response()->json($staff->only(['id', 'name', 'email']) + ['role' => $data['role']]);
        });
    }
}
