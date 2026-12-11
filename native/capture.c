// All positions and bounds use Quartz global display coordinates (logical points).
#include <CoreFoundation/CoreFoundation.h>
#include <CoreGraphics/CoreGraphics.h>
#include <dispatch/dispatch.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

static CGDirectDisplayID selected;
static CGRect last_bounds;
static CFMachPortRef tap;
static bool pressed[32];

static void fail(const char *message) {
    fprintf(stderr, "%s\n", message);
    exit(EXIT_FAILURE);
}

static void print_snapshot(const char *kind, CGRect bounds) {
    CGEventRef cursor = CGEventCreate(NULL);
    if (!cursor) fail("Cannot read the cursor. Run capture from the logged-in Mac desktop.");
    CGPoint p = CGEventGetLocation(cursor);
    CFRelease(cursor);
    printf("{\"kind\":\"%s\",\"frame\":{\"v\":1,\"type\":\"snapshot\","
           "\"x\":%.17g,\"y\":%.17g,\"display\":{\"id\":\"%u\",\"x\":%.17g,"
           "\"y\":%.17g,\"width\":%.17g,\"height\":%.17g}}}\n",
           kind, p.x, p.y, selected, bounds.origin.x, bounds.origin.y,
           bounds.size.width, bounds.size.height);
}

static CGRect current_bounds(void) {
    CGRect bounds = CGDisplayBounds(selected);
    if (!CGDisplayIsActive(selected) || CGRectIsEmpty(bounds))
        fail("Selected display is unavailable. Run --list-displays and select an active ID.");
    return bounds;
}

static void refresh_bounds(void) {
    CGRect bounds = current_bounds();
    if (!CGRectEqualToRect(last_bounds, bounds)) {
        last_bounds = bounds;
        print_snapshot("update", bounds);
    }
}

static void print_button(const char *type, const char *button, CGPoint p) {
    printf("{\"v\":1,\"type\":\"%s\",\"button\":\"%s\",\"x\":%.17g,\"y\":%.17g}\n",
           type, button, p.x, p.y);
}

static CGEventRef observe(CGEventTapProxy proxy, CGEventType type, CGEventRef event, void *context) {
    (void)proxy;
    (void)context;
    if (type == kCGEventTapDisabledByTimeout || type == kCGEventTapDisabledByUserInput) {
        memset(pressed, 0, sizeof(pressed));
        CGEventTapEnable(tap, true);
        return event;
    }
    CGPoint p = CGEventGetLocation(event);
    int64_t number = CGEventGetIntegerValueField(event, kCGMouseEventButtonNumber);
    bool tracked = number >= 0 && number < 32;
    switch (type) {
        case kCGEventLeftMouseDragged:
        case kCGEventRightMouseDragged:
        case kCGEventOtherMouseDragged:
            if (tracked) pressed[number] = false;
            // A drag is also a position update.
            /* fall through */
        case kCGEventMouseMoved:
            printf("{\"v\":1,\"type\":\"move\",\"x\":%.17g,\"y\":%.17g}\n", p.x, p.y);
            break;
        case kCGEventScrollWheel: {
            // Point deltas include precision trackpad scrolling on both axes.
            int64_t dx = CGEventGetIntegerValueField(event, kCGScrollWheelEventPointDeltaAxis2);
            int64_t dy = CGEventGetIntegerValueField(event, kCGScrollWheelEventPointDeltaAxis1);
            printf("{\"v\":1,\"type\":\"scroll\",\"deltaX\":%lld,\"deltaY\":%lld,"
                   "\"x\":%.17g,\"y\":%.17g}\n", dx, dy, p.x, p.y);
            break;
        }
        default: {
            char extra[32];
            snprintf(extra, sizeof(extra), "button-%lld", number);
            const char *button = number == 0 ? "primary" : number == 1 ? "secondary" :
                                 number == 2 ? "middle" : extra;
            bool down = type == kCGEventLeftMouseDown || type == kCGEventRightMouseDown || type == kCGEventOtherMouseDown;
            print_button(down ? "down" : "up", button, p);
            if (!down && tracked && pressed[number]) print_button("click", button, p);
            if (tracked) pressed[number] = down;
        }
    }
    return event;
}

int main(int argc, char **argv) {
    setvbuf(stdout, NULL, _IOLBF, 0);
    uint32_t count;
    if (CGGetActiveDisplayList(0, NULL, &count) != kCGErrorSuccess || count == 0)
        fail("No active displays. Run capture from the logged-in Mac desktop.");
    CGDirectDisplayID *displays = calloc(count, sizeof(*displays));
    if (!displays || CGGetActiveDisplayList(count, displays, &count) != kCGErrorSuccess)
        fail("Cannot enumerate displays. Check the Mac desktop session.");
    selected = CGMainDisplayID();
    if (argc == 2 && strcmp(argv[1], "--list-displays") == 0) {
        for (uint32_t i = 0; i < count; i++) {
            CGRect b = CGDisplayBounds(displays[i]);
            printf("%u%s  %.0fx%.0f at (%.0f, %.0f)\n", displays[i],
                   displays[i] == selected ? " (main)" : "", b.size.width,
                   b.size.height, b.origin.x, b.origin.y);
        }
        return 0;
    }
    if (argc == 2) {
        char *end;
        unsigned long id = strtoul(argv[1], &end, 10);
        if (*end || id > UINT32_MAX || id == 0)
            fail("Invalid display ID. Run --list-displays.");
        selected = (CGDirectDisplayID)id;
    }
    bool found = false;
    for (uint32_t i = 0; i < count; i++) found |= displays[i] == selected;
    free(displays);
    if (!found) fail("Selected display is unavailable. Run --list-displays and select an active ID.");
    last_bounds = current_bounds();

    const char *permission = "Open System Settings > Privacy & Security > Input Monitoring. "
        "Enable the app macOS identifies for this run (for example, Kepler or Terminal). "
        "Quit and reopen that app, then run npm start again.";
    if (!CGPreflightListenEventAccess() && !CGRequestListenEventAccess()) fail(permission);
    CGEventType events[] = { kCGEventMouseMoved, kCGEventLeftMouseDragged, kCGEventRightMouseDragged,
        kCGEventOtherMouseDragged, kCGEventLeftMouseDown, kCGEventLeftMouseUp, kCGEventRightMouseDown,
        kCGEventRightMouseUp, kCGEventOtherMouseDown, kCGEventOtherMouseUp, kCGEventScrollWheel };
    CGEventMask mask = 0;
    for (size_t i = 0; i < sizeof(events) / sizeof(*events); i++) mask |= CGEventMaskBit(events[i]);
    tap = CGEventTapCreate(kCGSessionEventTap, kCGHeadInsertEventTap, kCGEventTapOptionListenOnly,
                           mask, observe, NULL);
    if (!tap) fail(permission);
    CFRunLoopSourceRef source = CFMachPortCreateRunLoopSource(NULL, tap, 0);
    CFRunLoopAddSource(CFRunLoopGetMain(), source, kCFRunLoopCommonModes);
    CGEventTapEnable(tap, true);

    // A byte from the parent requests one fresh snapshot. EOF ends capture.
    dispatch_queue_t queue = dispatch_get_main_queue();
    dispatch_source_t input = dispatch_source_create(DISPATCH_SOURCE_TYPE_READ, STDIN_FILENO, 0, queue);
    dispatch_source_set_event_handler(input, ^{
        char requests[128];
        ssize_t n = read(STDIN_FILENO, requests, sizeof(requests));
        if (n <= 0) exit(n == 0 ? EXIT_SUCCESS : EXIT_FAILURE);
        refresh_bounds();
        for (ssize_t i = 0; i < n; i++) print_snapshot("reply", last_bounds);
    });
    dispatch_resume(input);
    dispatch_source_t timer = dispatch_source_create(DISPATCH_SOURCE_TYPE_TIMER, 0, 0, queue);
    dispatch_source_set_timer(timer, dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC / 2),
                              NSEC_PER_SEC / 2, NSEC_PER_SEC / 20);
    dispatch_source_set_event_handler(timer, ^{ refresh_bounds(); });
    dispatch_resume(timer);
    print_snapshot("ready", last_bounds);
    CFRunLoopRun();
    return 0;
}
