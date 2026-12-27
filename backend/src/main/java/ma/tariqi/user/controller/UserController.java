package ma.tariqi.user.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import ma.tariqi.common.security.AuthenticatedUser;
import ma.tariqi.user.dto.UserDtos.*;
import ma.tariqi.user.dto.UserResponse;
import ma.tariqi.user.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Tag(name = "Utilisateurs")
@RestController
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    public UserResponse me(@AuthenticationPrincipal AuthenticatedUser user) {
        return userService.me(user.id());
    }

    @PutMapping
    public UserResponse update(@AuthenticationPrincipal AuthenticatedUser user,
                               @Valid @RequestBody UpdateProfileRequest req) {
        return userService.updateProfile(user.id(), req);
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@AuthenticationPrincipal AuthenticatedUser user,
                               @Valid @RequestBody ChangePasswordRequest req) {
        userService.changePassword(user.id(), req);
    }

    @PutMapping("/preferences")
    public UserResponse preferences(@AuthenticationPrincipal AuthenticatedUser user,
                                    @Valid @RequestBody PreferencesRequest req) {
        return userService.updatePreferences(user.id(), req);
    }

    @PostMapping(value = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserResponse avatar(@AuthenticationPrincipal AuthenticatedUser user,
                               @RequestPart("file") MultipartFile file) {
        return userService.updateAvatar(user.id(), file);
    }

    @PutMapping("/push-token")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void pushToken(@AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody PushTokenRequest req) {
        userService.updatePushToken(user.id(), req);
    }

    @PutMapping("/location")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void location(@AuthenticationPrincipal AuthenticatedUser user,
                         @Valid @RequestBody LocationUpdateRequest req) {
        userService.updateLocation(user.id(), req);
    }

    @GetMapping("/stats")
    public UserStatsResponse stats(@AuthenticationPrincipal AuthenticatedUser user) {
        return userService.stats(user.id());
    }

    @GetMapping("/favorites")
    public List<FavoriteResponse> favorites(@AuthenticationPrincipal AuthenticatedUser user) {
        return userService.listFavorites(user.id());
    }

    @PostMapping("/favorites")
    @ResponseStatus(HttpStatus.CREATED)
    public FavoriteResponse addFavorite(@AuthenticationPrincipal AuthenticatedUser user,
                                        @Valid @RequestBody FavoriteRequest req) {
        return userService.addFavorite(user.id(), req);
    }

    @DeleteMapping("/favorites/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteFavorite(@AuthenticationPrincipal AuthenticatedUser user, @PathVariable Long id) {
        userService.deleteFavorite(user.id(), id);
    }
}
