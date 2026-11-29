#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#define WIN32_LEAN_AND_MEAN
#define CINTERFACE
#define COBJMACROS

#include <windows.h>
#include <shellapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <objbase.h>
#include <wchar.h>
#include "EventToken.h"
#include "WebView2.h"

#define IDI_APPICON      101
#define IDR_HTML_APP     201
#define IDR_WEBVIEW2_DLL 202

#ifndef DWMWA_USE_IMMERSIVE_DARK_MODE
#define DWMWA_USE_IMMERSIVE_DARK_MODE 20
#endif

static const WCHAR APP_NAME[]         = L"Biorreactor";
static const WCHAR WINDOW_CLASS[]     = L"BiorreactorNativeHostWnd";
static const WCHAR WINDOW_TITLE[]     = L"Biorreactor con serpentín helicoidal";

static HINSTANCE                  g_hInst            = NULL;
static HWND                       g_hwnd             = NULL;
static HMODULE                    g_hWebView2Loader  = NULL;
static ICoreWebView2Environment*  g_env              = NULL;
static ICoreWebView2Controller*   g_controller       = NULL;
static ICoreWebView2*             g_webview          = NULL;
static BOOL                       g_fallbackLaunched = FALSE;

static WCHAR g_appDataDir[MAX_PATH] = {0};
static WCHAR g_userDataDir[MAX_PATH] = {0};
static WCHAR g_htmlPath[MAX_PATH]    = {0};
static WCHAR g_dllPath[MAX_PATH]     = {0};
static WCHAR g_fileUrl[2048]         = {0};

typedef HRESULT (STDAPICALLTYPE *PFN_CreateCoreWebView2EnvironmentWithOptions)(
    PCWSTR browserExecutableFolder,
    PCWSTR userDataFolder,
    ICoreWebView2EnvironmentOptions* environmentOptions,
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler* environmentCreatedHandler);

typedef HRESULT (WINAPI *PFN_DwmSetWindowAttribute)(
    HWND hwnd,
    DWORD dwAttribute,
    LPCVOID pvAttribute,
    DWORD cbAttribute);

static void EnableDarkTitleBar(HWND hwnd) {
    HMODULE hDwm = LoadLibraryW(L"dwmapi.dll");
    if (!hDwm) return;
    PFN_DwmSetWindowAttribute pfn =
        (PFN_DwmSetWindowAttribute)(void*)GetProcAddress(hDwm, "DwmSetWindowAttribute");
    if (pfn) {
        BOOL dark = TRUE;
        if (FAILED(pfn(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE, &dark, sizeof(dark)))) {
            pfn(hwnd, 19, &dark, sizeof(dark));
        }
    }
    FreeLibrary(hDwm);
}

static BOOL EnsureDir(const WCHAR* path) {
    DWORD attr = GetFileAttributesW(path);
    if (attr != INVALID_FILE_ATTRIBUTES && (attr & FILE_ATTRIBUTE_DIRECTORY)) {
        return TRUE;
    }
    return CreateDirectoryW(path, NULL) || GetLastError() == ERROR_ALREADY_EXISTS;
}

static BOOL ExtractResourceToFile(UINT resId, const WCHAR* destPath) {
    HRSRC hRes = FindResourceW(g_hInst, MAKEINTRESOURCEW(resId), RT_RCDATA);
    if (!hRes) return FALSE;

    DWORD resSize = SizeofResource(g_hInst, hRes);
    HGLOBAL hMem = LoadResource(g_hInst, hRes);
    if (!hMem || resSize == 0) return FALSE;

    const void* pData = LockResource(hMem);
    if (!pData) return FALSE;

    /* Skip overwriting if the existing file already matches the embedded size */
    WIN32_FILE_ATTRIBUTE_DATA fad;
    if (GetFileAttributesExW(destPath, GetFileExInfoStandard, &fad)) {
        if (!(fad.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY) &&
            fad.nFileSizeHigh == 0 &&
            fad.nFileSizeLow == resSize) {
            return TRUE;
        }
    }

    HANDLE hFile = CreateFileW(
        destPath,
        GENERIC_WRITE,
        FILE_SHARE_READ,
        NULL,
        CREATE_ALWAYS,
        FILE_ATTRIBUTE_NORMAL,
        NULL);

    if (hFile == INVALID_HANDLE_VALUE) {
        /* If another instance holds WebView2Loader.dll open, allow reuse if present */
        if (GetFileAttributesW(destPath) != INVALID_FILE_ATTRIBUTES) {
            return TRUE;
        }
        return FALSE;
    }

    DWORD written = 0;
    BOOL ok = WriteFile(hFile, pData, resSize, &written, NULL) && (written == resSize);
    CloseHandle(hFile);
    return ok;
}

static BOOL FileExistsW(const WCHAR* path) {
    DWORD attr = GetFileAttributesW(path);
    return (attr != INVALID_FILE_ATTRIBUTES) && !(attr & FILE_ATTRIBUTE_DIRECTORY);
}

static BOOL FindBrowserExe(WCHAR* outPath, DWORD outCap) {
    const WCHAR* envRoots[] = {
        L"ProgramFiles(x86)",
        L"ProgramFiles",
        L"LocalAppData"
    };
    const WCHAR* subPaths[] = {
        L"\\Microsoft\\Edge\\Application\\msedge.exe",
        L"\\Google\\Chrome\\Application\\chrome.exe"
    };

    for (int s = 0; s < 2; s++) {
        for (int e = 0; e < 3; e++) {
            WCHAR base[MAX_PATH] = {0};
            DWORD n = GetEnvironmentVariableW(envRoots[e], base, MAX_PATH);
            if (n > 0 && n < MAX_PATH) {
                WCHAR candidate[MAX_PATH] = {0};
                if (_snwprintf(candidate, MAX_PATH - 1, L"%s%s", base, subPaths[s]) > 0) {
                    if (FileExistsW(candidate)) {
                        wcsncpy(outPath, candidate, outCap - 1);
                        outPath[outCap - 1] = L'\0';
                        return TRUE;
                    }
                }
            }
        }
        const WCHAR* exeName = (s == 0) ? L"msedge.exe" : L"chrome.exe";
        if (SearchPathW(NULL, exeName, NULL, outCap, outPath, NULL) > 0) {
            return TRUE;
        }
    }
    return FALSE;
}

static void FallbackLaunchBrowser(void) {
    if (g_fallbackLaunched) return;
    g_fallbackLaunched = TRUE;

    WCHAR browserExe[MAX_PATH] = {0};
    if (FindBrowserExe(browserExe, MAX_PATH)) {
        WCHAR profileDir[MAX_PATH] = {0};
        _snwprintf(profileDir, MAX_PATH - 1, L"%s\\browser-profile", g_appDataDir);
        EnsureDir(profileDir);

        WCHAR cmdLine[4096] = {0};
        _snwprintf(
            cmdLine,
            4095,
            L"\"%s\" --app=\"%s\" --user-data-dir=\"%s\" --no-first-run --disable-features=Translate",
            browserExe,
            g_fileUrl,
            profileDir);

        STARTUPINFOW si;
        PROCESS_INFORMATION pi;
        ZeroMemory(&si, sizeof(si));
        ZeroMemory(&pi, sizeof(pi));
        si.cb = sizeof(si);

        if (CreateProcessW(browserExe, cmdLine, NULL, NULL, FALSE, 0, NULL, NULL, &si, &pi)) {
            CloseHandle(pi.hThread);
            CloseHandle(pi.hProcess);
            if (g_hwnd) DestroyWindow(g_hwnd);
            return;
        }
    }

    /* Final fallback: open HTML in system default browser */
    HINSTANCE shellResult = ShellExecuteW(NULL, L"open", g_htmlPath, NULL, NULL, SW_SHOWNORMAL);
    if ((INT_PTR)shellResult > 32) {
        if (g_hwnd) DestroyWindow(g_hwnd);
        return;
    }

    WCHAR message[1200] = {0};
    _snwprintf(
        message,
        1199,
        L"No se pudo iniciar la aplicación.\n\n"
        L"Instala Microsoft Edge WebView2 Runtime desde:\n"
        L"https://developer.microsoft.com/microsoft-edge/webview2/\n\n"
        L"También puedes abrir manualmente este archivo en un navegador:\n%s",
        g_htmlPath);
    MessageBoxW(g_hwnd, message, WINDOW_TITLE, MB_ICONERROR | MB_OK);
    if (g_hwnd) DestroyWindow(g_hwnd);
}

static void ResizeWebView(void) {
    if (!g_controller || !g_hwnd) return;
    RECT bounds;
    GetClientRect(g_hwnd, &bounds);
    ICoreWebView2Controller_put_Bounds(g_controller, bounds);
}

/* ---------- COM Handlers for WebView2 C Interface ---------- */

typedef struct {
    ICoreWebView2CreateCoreWebView2ControllerCompletedHandler iface;
    LONG refCount;
} ControllerCompletedHandler;

static HRESULT STDMETHODCALLTYPE CtrlHandler_QueryInterface(
    ICoreWebView2CreateCoreWebView2ControllerCompletedHandler* This,
    REFIID riid,
    void** ppvObject) {
    if (!ppvObject) return E_POINTER;
    if (IsEqualIID(riid, &IID_IUnknown) ||
        IsEqualIID(riid, &IID_ICoreWebView2CreateCoreWebView2ControllerCompletedHandler)) {
        *ppvObject = This;
        ICoreWebView2CreateCoreWebView2ControllerCompletedHandler_AddRef(This);
        return S_OK;
    }
    *ppvObject = NULL;
    return E_NOINTERFACE;
}

static ULONG STDMETHODCALLTYPE CtrlHandler_AddRef(
    ICoreWebView2CreateCoreWebView2ControllerCompletedHandler* This) {
    ControllerCompletedHandler* self = (ControllerCompletedHandler*)This;
    return (ULONG)InterlockedIncrement(&self->refCount);
}

static ULONG STDMETHODCALLTYPE CtrlHandler_Release(
    ICoreWebView2CreateCoreWebView2ControllerCompletedHandler* This) {
    ControllerCompletedHandler* self = (ControllerCompletedHandler*)This;
    return (ULONG)InterlockedDecrement(&self->refCount);
}

static HRESULT STDMETHODCALLTYPE CtrlHandler_Invoke(
    ICoreWebView2CreateCoreWebView2ControllerCompletedHandler* This,
    HRESULT errorCode,
    ICoreWebView2Controller* controller) {
    (void)This;
    if (FAILED(errorCode) || !controller) {
        FallbackLaunchBrowser();
        return S_OK;
    }

    g_controller = controller;
    ICoreWebView2Controller_AddRef(g_controller);

    if (SUCCEEDED(ICoreWebView2Controller_get_CoreWebView2(g_controller, &g_webview)) && g_webview) {
        ICoreWebView2Settings* settings = NULL;
        if (SUCCEEDED(ICoreWebView2_get_Settings(g_webview, &settings)) && settings) {
            ICoreWebView2Settings_put_IsStatusBarEnabled(settings, FALSE);
            ICoreWebView2Settings_Release(settings);
        }
        ResizeWebView();
        ICoreWebView2Controller_put_IsVisible(g_controller, TRUE);
        ICoreWebView2_Navigate(g_webview, g_fileUrl);
    } else {
        FallbackLaunchBrowser();
    }
    return S_OK;
}

static ICoreWebView2CreateCoreWebView2ControllerCompletedHandlerVtbl g_ctrlVtbl = {
    CtrlHandler_QueryInterface,
    CtrlHandler_AddRef,
    CtrlHandler_Release,
    CtrlHandler_Invoke
};

static ControllerCompletedHandler g_ctrlHandler = {
    { &g_ctrlVtbl },
    1
};

typedef struct {
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler iface;
    LONG refCount;
} EnvironmentCompletedHandler;

static HRESULT STDMETHODCALLTYPE EnvHandler_QueryInterface(
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler* This,
    REFIID riid,
    void** ppvObject) {
    if (!ppvObject) return E_POINTER;
    if (IsEqualIID(riid, &IID_IUnknown) ||
        IsEqualIID(riid, &IID_ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler)) {
        *ppvObject = This;
        ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler_AddRef(This);
        return S_OK;
    }
    *ppvObject = NULL;
    return E_NOINTERFACE;
}

static ULONG STDMETHODCALLTYPE EnvHandler_AddRef(
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler* This) {
    EnvironmentCompletedHandler* self = (EnvironmentCompletedHandler*)This;
    return (ULONG)InterlockedIncrement(&self->refCount);
}

static ULONG STDMETHODCALLTYPE EnvHandler_Release(
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler* This) {
    EnvironmentCompletedHandler* self = (EnvironmentCompletedHandler*)This;
    return (ULONG)InterlockedDecrement(&self->refCount);
}

static HRESULT STDMETHODCALLTYPE EnvHandler_Invoke(
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler* This,
    HRESULT errorCode,
    ICoreWebView2Environment* env) {
    (void)This;
    if (FAILED(errorCode) || !env) {
        FallbackLaunchBrowser();
        return S_OK;
    }

    g_env = env;
    ICoreWebView2Environment_AddRef(g_env);

    HRESULT hr = ICoreWebView2Environment_CreateCoreWebView2Controller(
        g_env,
        g_hwnd,
        &g_ctrlHandler.iface);

    if (FAILED(hr)) {
        FallbackLaunchBrowser();
    }
    return S_OK;
}

static ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandlerVtbl g_envVtbl = {
    EnvHandler_QueryInterface,
    EnvHandler_AddRef,
    EnvHandler_Release,
    EnvHandler_Invoke
};

static EnvironmentCompletedHandler g_envHandler = {
    { &g_envVtbl },
    1
};

static void InitWebView2(void) {
    g_hWebView2Loader = LoadLibraryW(g_dllPath);
    if (!g_hWebView2Loader) {
        g_hWebView2Loader = LoadLibraryW(L"WebView2Loader.dll");
    }
    if (!g_hWebView2Loader) {
        FallbackLaunchBrowser();
        return;
    }

    PFN_CreateCoreWebView2EnvironmentWithOptions pfnCreateEnv =
        (PFN_CreateCoreWebView2EnvironmentWithOptions)(void*)GetProcAddress(
            g_hWebView2Loader, "CreateCoreWebView2EnvironmentWithOptions");

    if (!pfnCreateEnv) {
        FallbackLaunchBrowser();
        return;
    }

    HRESULT hr = pfnCreateEnv(NULL, g_userDataDir, NULL, &g_envHandler.iface);
    if (FAILED(hr)) {
        FallbackLaunchBrowser();
    }
}

static LRESULT CALLBACK WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_SIZE:
            ResizeWebView();
            return 0;

        case WM_DPICHANGED: {
            const RECT* suggested = (const RECT*)lParam;
            if (suggested) {
                SetWindowPos(
                    hwnd,
                    NULL,
                    suggested->left,
                    suggested->top,
                    suggested->right - suggested->left,
                    suggested->bottom - suggested->top,
                    SWP_NOZORDER | SWP_NOACTIVATE);
                ResizeWebView();
            }
            return 0;
        }

        case WM_ERASEBKGND: {
            HDC hdc = (HDC)wParam;
            RECT rc;
            GetClientRect(hwnd, &rc);
            HBRUSH br = CreateSolidBrush(RGB(13, 13, 13));
            FillRect(hdc, &rc, br);
            DeleteObject(br);
            return 1;
        }

        case WM_DESTROY:
            if (g_webview) {
                ICoreWebView2_Release(g_webview);
                g_webview = NULL;
            }
            if (g_controller) {
                ICoreWebView2Controller_Close(g_controller);
                ICoreWebView2Controller_Release(g_controller);
                g_controller = NULL;
            }
            if (g_env) {
                ICoreWebView2Environment_Release(g_env);
                g_env = NULL;
            }
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(hwnd, msg, wParam, lParam);
}

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE hPrevInstance, PWSTR pCmdLine, int nCmdShow) {
    (void)hPrevInstance;
    (void)pCmdLine;

    g_hInst = hInstance;
    CoInitializeEx(NULL, COINIT_APARTMENTTHREADED);

    /* Resolve %LOCALAPPDATA%\Biorreactor\ */
    WCHAR localAppData[MAX_PATH] = {0};
    if (FAILED(SHGetFolderPathW(NULL, CSIDL_LOCAL_APPDATA, NULL, 0, localAppData))) {
        GetTempPathW(MAX_PATH, localAppData);
    }

    _snwprintf(g_appDataDir, MAX_PATH - 1, L"%s\\%s", localAppData, APP_NAME);
    EnsureDir(g_appDataDir);

    _snwprintf(g_userDataDir, MAX_PATH - 1, L"%s\\WebView2", g_appDataDir);
    EnsureDir(g_userDataDir);

    _snwprintf(g_htmlPath, MAX_PATH - 1, L"%s\\Biorreactor.html", g_appDataDir);
    _snwprintf(g_dllPath, MAX_PATH - 1, L"%s\\WebView2Loader.dll", g_appDataDir);

    if (!ExtractResourceToFile(IDR_HTML_APP, g_htmlPath)) {
        MessageBoxW(NULL, L"No se pudo extraer la aplicación HTML local.", WINDOW_TITLE, MB_ICONERROR | MB_OK);
        CoUninitialize();
        return 1;
    }
    ExtractResourceToFile(IDR_WEBVIEW2_DLL, g_dllPath);

    DWORD urlLen = (DWORD)(sizeof(g_fileUrl) / sizeof(g_fileUrl[0]));
    if (FAILED(UrlCreateFromPathW(g_htmlPath, g_fileUrl, &urlLen, 0))) {
        _snwprintf(g_fileUrl, 2047, L"file:///%s", g_htmlPath);
    }

    HICON hIconBig = (HICON)LoadImageW(
        hInstance,
        MAKEINTRESOURCEW(IDI_APPICON),
        IMAGE_ICON,
        GetSystemMetrics(SM_CXICON),
        GetSystemMetrics(SM_CYICON),
        LR_DEFAULTCOLOR);
    HICON hIconSmall = (HICON)LoadImageW(
        hInstance,
        MAKEINTRESOURCEW(IDI_APPICON),
        IMAGE_ICON,
        GetSystemMetrics(SM_CXSMICON),
        GetSystemMetrics(SM_CYSMICON),
        LR_DEFAULTCOLOR);

    HBRUSH hBgBrush = CreateSolidBrush(RGB(13, 13, 13));

    WNDCLASSEXW wc;
    ZeroMemory(&wc, sizeof(wc));
    wc.cbSize        = sizeof(wc);
    wc.style         = CS_HREDRAW | CS_VREDRAW;
    wc.lpfnWndProc   = WndProc;
    wc.hInstance     = hInstance;
    wc.hIcon         = hIconBig;
    wc.hIconSm       = hIconSmall;
    wc.hCursor       = LoadCursorW(NULL, IDC_ARROW);
    wc.hbrBackground = hBgBrush;
    wc.lpszClassName = WINDOW_CLASS;

    if (!RegisterClassExW(&wc)) {
        CoUninitialize();
        return 1;
    }

    RECT wa;
    if (!SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0)) {
        wa.left = 0; wa.top = 0; wa.right = 1280; wa.bottom = 800;
    }
    int waW = wa.right - wa.left;
    int waH = wa.bottom - wa.top;
    int winW = (waW * 92) / 100;
    int winH = (waH * 92) / 100;
    if (winW > 1340) winW = 1340;
    if (winH > 880)  winH = 880;
    if (winW < 640)  winW = waW;
    if (winH < 480)  winH = waH;

    int winX = wa.left + (waW - winW) / 2;
    int winY = wa.top + (waH - winH) / 2;

    g_hwnd = CreateWindowExW(
        0,
        WINDOW_CLASS,
        WINDOW_TITLE,
        WS_OVERLAPPEDWINDOW,
        winX, winY, winW, winH,
        NULL, NULL, hInstance, NULL);

    if (!g_hwnd) {
        CoUninitialize();
        return 1;
    }

    if (hIconBig)   SendMessageW(g_hwnd, WM_SETICON, ICON_BIG, (LPARAM)hIconBig);
    if (hIconSmall) SendMessageW(g_hwnd, WM_SETICON, ICON_SMALL, (LPARAM)hIconSmall);
    EnableDarkTitleBar(g_hwnd);

    ShowWindow(g_hwnd, nCmdShow);
    UpdateWindow(g_hwnd);

    InitWebView2();

    MSG msg;
    while (GetMessageW(&msg, NULL, 0, 0) > 0) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }

    if (g_hWebView2Loader) {
        FreeLibrary(g_hWebView2Loader);
        g_hWebView2Loader = NULL;
    }
    DeleteObject(hBgBrush);
    CoUninitialize();
    return (int)msg.wParam;
}
